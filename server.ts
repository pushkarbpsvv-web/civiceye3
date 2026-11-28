import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentParameters } from '@google/genai';
import { createServer as createViteServer } from 'vite';

/**
 * CivicEye Express Server
 * - Connects to Gemini Vision API (`gemini-4-hydrogen` with `gemini-3.1-flash-lite` quota fallback) via POST /api/analyze
 * - Provides Google Search & Google Maps Grounding with TTL caching and graceful municipal directory fallback
 * - Stores newly pinned hazard reports in memory via GET/POST /api/hazards
 * - Serves Vite dev middleware in development or /dist static files in production
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const SAMPLE_IMAGES_DIR = path.resolve(__dirname, 'src/assets/images');
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const GROUNDING_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const ALLOWED_CATEGORIES = [
  'pothole',
  'damaged-road',
  'exposed-wires',
  'broken-streetlight',
  'open-manhole',
  'garbage',
  'other',
] as const;

const ALLOWED_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;

interface CityFallbackInfo {
  civicBody: string;
  portalUrl: string;
  portalLabel: string;
  helpline: string;
  utilityName: string;
  utilityHelpline: string;
}

const CITY_CIVIC_DIRECTORY: Record<string, CityFallbackInfo> = {
  Bengaluru: {
    civicBody: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    portalUrl: 'https://nammabengaluru.org.in/',
    portalLabel: 'BBMP / Sahaaya Citizen Grievance Portal',
    helpline: 'BBMP Control Room: 1533 / +91-80-22660000',
    utilityName: 'BESCOM Electricity Helpline',
    utilityHelpline: '1912',
  },
  Mumbai: {
    civicBody: 'Brihanmumbai Municipal Corporation (BMC)',
    portalUrl: 'https://portal.mcgm.gov.in/',
    portalLabel: 'MyBMC Civic Grievance Portal',
    helpline: 'BMC Disaster & Civic Helpline: 1916',
    utilityName: 'BEST / Adani / Tata Power Helpline',
    utilityHelpline: '1912 / 19122',
  },
  'Delhi NCR': {
    civicBody: 'Municipal Corporation of Delhi (MCD)',
    portalUrl: 'https://mcdonline.nic.in/',
    portalLabel: 'MCD 311 Citizen Grievance Portal',
    helpline: 'MCD Central Helpline: 155305 / 311 App',
    utilityName: 'BSES / Tata Power DDL Helpline',
    utilityHelpline: '19123 / 19124',
  },
  Hyderabad: {
    civicBody: 'Greater Hyderabad Municipal Corporation (GHMC)',
    portalUrl: 'https://www.ghmc.gov.in/',
    portalLabel: 'MyGHMC Citizen Portal',
    helpline: 'GHMC Citizen Call Center: 040-21111111',
    utilityName: 'TGSPDCL Electricity Helpline',
    utilityHelpline: '1912',
  },
  Pune: {
    civicBody: 'Pune Municipal Corporation (PMC)',
    portalUrl: 'https://pmc.gov.in/',
    portalLabel: 'PMC Care Grievance Portal',
    helpline: 'PMC Toll-Free Helpline: 1800-1030-222',
    utilityName: 'MSEDCL Electricity Helpline',
    utilityHelpline: '1912 / 19120',
  },
  Chennai: {
    civicBody: 'Greater Chennai Corporation (GCC)',
    portalUrl: 'https://chennaicorporation.gov.in/',
    portalLabel: 'Namma Chennai Civic Portal',
    helpline: 'GCC Citizen Helpline: 1913',
    utilityName: 'TANGEDCO Electricity Helpline',
    utilityHelpline: '94987 94987 / 1912',
  },
};

// Lightweight in-memory list of newly submitted reports during the server session
const submittedReports: Array<Record<string, unknown>> = [];

// Short-lived cache to avoid redundant Gemini Grounding calls for identical locations
const groundingCache = new Map<string, { expiresAt: number; payload: unknown }>();

function getCachedGrounding<T>(key: string): T | null {
  const entry = groundingCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    groundingCache.delete(key);
    return null;
  }
  return entry.payload as T;
}

function setCachedGrounding(key: string, payload: unknown): void {
  if (groundingCache.size > 150) {
    const oldestKey = groundingCache.keys().next().value;
    if (oldestKey) groundingCache.delete(oldestKey);
  }
  groundingCache.set(key, {
    expiresAt: Date.now() + GROUNDING_CACHE_TTL_MS,
    payload,
  });
}

function isQuotaError(message: string): boolean {
  return message.includes('RESOURCE_EXHAUSTED') || message.includes('"code":429') || message.includes('429');
}

async function generateWithQuotaFallback(
  ai: GoogleGenAI,
  buildParams: (model: string) => GenerateContentParameters
) {
  try {
    return await ai.models.generateContent(buildParams('gemini-4-hydrogen'));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isQuotaError(msg)) {
      return await ai.models.generateContent(buildParams('gemini-3.1-flash-lite'));
    }
    throw err;
  }
}

function buildSearchDirectoryFallback(
  city: string,
  ward: string,
  category: string,
  streetAddress: string
) {
  const info = CITY_CIVIC_DIRECTORY[city] ?? {
    civicBody: `${city} Municipal Corporation`,
    portalUrl: 'https://pgportal.gov.in/',
    portalLabel: 'CPGRAMS National Public Grievance Portal',
    helpline: 'National Emergency Helpline: 112',
    utilityName: 'State Electricity & Utility Helpline',
    utilityHelpline: '1912',
  };

  const isElectrical = category === 'exposed-wires' || category === 'broken-streetlight';

  const summaryLines = [
    `• Civic Authority: ${info.civicBody}${ward ? ` (${ward})` : ''}`,
    `• Municipal Helpline: ${info.helpline}`,
    isElectrical
      ? `• Power Safety Escalation: ${info.utilityName} — Dial ${info.utilityHelpline} immediately for exposed cables or transformer sparks.`
      : `• Ward Escalation: Reference "${streetAddress || city}" with attached photo evidence and GPS coordinates.`,
    '• Emergency Services: Dial 112 if traffic movement or pedestrian safety is at immediate risk.',
  ];

  return {
    summaryMarkdown: summaryLines.join('\n'),
    sources: [
      { title: info.portalLabel, uri: info.portalUrl },
      { title: 'National Public Grievance Portal (CPGRAMS)', uri: 'https://pgportal.gov.in/' },
    ],
    isFallback: true,
    notice: 'Showing verified municipal directory while live AI search quota resets.',
  };
}

function buildMapsDirectoryFallback(
  city: string,
  streetAddress: string,
  category: string,
  lat: number,
  lng: number
) {
  const info = CITY_CIVIC_DIRECTORY[city] ?? {
    civicBody: `${city} Municipal Corporation`,
    portalUrl: 'https://pgportal.gov.in/',
    portalLabel: 'Municipal Portal',
    helpline: '112',
    utilityName: 'Electricity Utility Office',
    utilityHelpline: '1912',
  };

  const isElectrical = category === 'exposed-wires' || category === 'broken-streetlight';
  const wardSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${info.civicBody} ward office near ${lat.toFixed(4)},${lng.toFixed(4)}`
  )}`;
  const utilityOrHospitalQuery = isElectrical
    ? `${info.utilityName} sub station near ${lat.toFixed(4)},${lng.toFixed(4)}`
    : `hospital and school near ${streetAddress}, ${city}`;
  const secondarySearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    utilityOrHospitalQuery
  )}`;

  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  const formattedCoord = `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;

  const summaryLines = [
    `• Coordinates anchored at ${formattedCoord} near ${streetAddress} (${city}).`,
    `• Nearest Civic Office: Use the Google Maps links below to route complaints to the closest ${info.civicBody} ward office.`,
    isElectrical
      ? `• Electrical Proximity Priority: Verify distance to the nearest ${info.utilityName} sub-station before approaching live conductors.`
      : '• Public Safety Priority: Check proximity to nearby hospitals, schools, and metro/bus corridors when requesting emergency barricading.',
  ];

  return {
    summaryMarkdown: summaryLines.join('\n'),
    places: [
      {
        title: `Search nearest ${info.civicBody} Ward Office on Google Maps`,
        uri: wardSearchUrl,
        reviewSnippets: [],
      },
      {
        title: isElectrical
          ? `Search nearest ${info.utilityName} Office on Google Maps`
          : `Search nearby Hospitals & Schools near ${streetAddress} on Google Maps`,
        uri: secondarySearchUrl,
        reviewSnippets: [],
      },
    ],
    isFallback: true,
    notice: 'Showing direct Google Maps facility search links while live AI grounding quota resets.',
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    ''
  )
    .trim()
    .replace(/^['"]|['"]$/g, '');
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveImageInput(imageUrl: string): { mimeType: string; data: string } {
  // Case 1: Base64 Data URL from file upload or live camera capture
  const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    imageUrl.trim()
  );
  if (dataUrlMatch) {
    const rawMime = dataUrlMatch[1].toLowerCase();
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    const base64Data = dataUrlMatch[2].replace(/\s+/g, '');
    const estimatedBytes = Math.floor((base64Data.length * 3) / 4);
    if (estimatedBytes === 0 || estimatedBytes > MAX_IMAGE_BYTES) {
      throw new Error('INVALID_IMAGE_SIZE');
    }
    return { mimeType, data: base64Data };
  }

  // Case 2: Local built-in sample street photo under /src/assets/images/
  if (imageUrl.startsWith('/src/assets/images/')) {
    const fileName = path.basename(imageUrl);
    const resolvedPath = path.resolve(SAMPLE_IMAGES_DIR, fileName);
    if (!resolvedPath.startsWith(SAMPLE_IMAGES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      throw new Error('SAMPLE_IMAGE_NOT_FOUND');
    }
    const ext = path.extname(resolvedPath).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const fileBuffer = fs.readFileSync(resolvedPath);
    return { mimeType, data: fileBuffer.toString('base64') };
  }

  throw new Error('UNSUPPORTED_IMAGE_FORMAT');
}

function sanitizeText(value: unknown, maxLength = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health-check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'CivicEye' });
  });

  // Real Gemini Vision API analysis endpoint
  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body.imageUrl !== 'string' || !body.imageUrl.trim()) {
        res.status(400).json({ error: 'An image is required for AI hazard analysis.' });
        return;
      }

      let imagePartData: { mimeType: string; data: string };
      try {
        imagePartData = resolveImageInput(body.imageUrl);
      } catch (imgErr) {
        const code = imgErr instanceof Error ? imgErr.message : '';
        if (code === 'INVALID_IMAGE_SIZE') {
          res.status(400).json({ error: 'Image is empty or exceeds the 10 MB upload limit.' });
          return;
        }
        if (code === 'SAMPLE_IMAGE_NOT_FOUND') {
          res.status(404).json({ error: 'Selected sample street image could not be found.' });
          return;
        }
        res.status(400).json({
          error: 'Unsupported image format. Please upload a JPG, PNG, or WebP photograph.',
        });
        return;
      }

      const city = sanitizeText(body.city, 80) || 'Bengaluru';
      const ward = sanitizeText(body.ward, 120) || 'Municipal Ward';
      const streetAddress = sanitizeText(body.streetAddress, 200) || 'Reported urban street';
      const coordinatesLabel = sanitizeText(body.coordinatesLabel, 80);
      const citizenNotes = sanitizeText(body.citizenNotes, 400);
      const selectedCategory = sanitizeText(body.selectedCategory, 40) || 'auto';

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient();
      } catch {
        res.status(500).json({
          error:
            'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const promptText = [
        `Inspect the uploaded photograph from ${streetAddress} (${ward}, ${city}, India)${coordinatesLabel ? ` at GPS coordinates ${coordinatesLabel}` : ''}.`,
        citizenNotes ? `Citizen notes: "${citizenNotes}".` : '',
        selectedCategory !== 'auto'
          ? `Citizen suggested category: "${selectedCategory}". Still verify directly from the visual evidence in the photo.`
          : 'Auto-detect the exact civic hazard directly from the photo.',
        'Classify the hazard into one of: pothole, damaged-road, exposed-wires, broken-streetlight, open-manhole, garbage, or other.',
        'Determine severity dynamically (critical, high, medium, or low) based on actual visual risk to pedestrians, two-wheelers, and commuters.',
        'If the image does NOT depict a real civic or street hazard (for example, an indoor room, selfie, blank wall, or clean unobstructed road), set isHazardDetected to false, severity to low, detectedCategory to other, and honestly describe what is actually visible.',
        'Identify the specific municipal authority / utility department in the given Indian city responsible for fixing what is seen in the image.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateWithQuotaFallback(ai, (model) => ({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: imagePartData.mimeType,
                data: imagePartData.data,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          systemInstruction:
            'You are an experienced municipal civil and electrical safety inspector for Indian cities (BBMP, BMC, MCD, GHMC, PMC, GCC, BESCOM, BEST, etc.). Analyze uploaded street photographs objectively and accurately. Base every observation strictly on what is visible in the photograph. Keep summaries concise (1-2 sentences), list 2-4 concrete visual observations, 2-3 public safety risks, and a realistic Indian municipal department and action window.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isHazardDetected: {
                type: Type.BOOLEAN,
                description:
                  'True if an actual civic or urban infrastructure hazard is visible in the photo; false if no hazard is present.',
              },
              detectedCategory: {
                type: Type.STRING,
                enum: [...ALLOWED_CATEGORIES],
                description: 'Best matching civic hazard category based on visual evidence.',
              },
              hazardTitle: {
                type: Type.STRING,
                description:
                  'Short, clear title describing the specific hazard seen in the photo (max 10 words).',
              },
              severity: {
                type: Type.STRING,
                enum: [...ALLOWED_SEVERITIES],
                description:
                  'Risk severity: critical (immediate life/limb danger like open manhole or exposed live wires), high (serious crash/injury risk), medium (moderate road/waste/lighting disruption), low (minor issue or no hazard).',
              },
              confidencePercent: {
                type: Type.INTEGER,
                description: 'Visual classification confidence from 0 to 100.',
              },
              summary: {
                type: Type.STRING,
                description: 'Concise 1-2 sentence assessment of what the photo shows.',
              },
              physicalObservations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 4 specific visual details observed directly in the photo.',
              },
              publicSafetyRisks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 concrete risks to pedestrians, two-wheelers, or commuters.',
              },
              recommendedDepartment: {
                type: Type.STRING,
                description:
                  'Specific Indian municipal body or power utility department for the given city.',
              },
              recommendedActionWindow: {
                type: Type.STRING,
                description: 'Realistic target timeframe for repair or barricading.',
              },
            },
            required: [
              'isHazardDetected',
              'detectedCategory',
              'hazardTitle',
              'severity',
              'confidencePercent',
              'summary',
              'physicalObservations',
              'publicSafetyRisks',
              'recommendedDepartment',
              'recommendedActionWindow',
            ],
          },
        },
      }));

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini Vision returned an empty response. Please retry.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;

      const detectedCategory = ALLOWED_CATEGORIES.includes(
        parsed.detectedCategory as (typeof ALLOWED_CATEGORIES)[number]
      )
        ? (parsed.detectedCategory as (typeof ALLOWED_CATEGORIES)[number])
        : 'other';

      const severity = ALLOWED_SEVERITIES.includes(
        parsed.severity as (typeof ALLOWED_SEVERITIES)[number]
      )
        ? (parsed.severity as (typeof ALLOWED_SEVERITIES)[number])
        : 'medium';

      const rawConfidence =
        typeof parsed.confidencePercent === 'number' ? parsed.confidencePercent : 85;
      const confidencePercent = Math.max(0, Math.min(100, Math.round(rawConfidence)));

      const physicalObservations = Array.isArray(parsed.physicalObservations)
        ? parsed.physicalObservations.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        : [];

      const publicSafetyRisks = Array.isArray(parsed.publicSafetyRisks)
        ? parsed.publicSafetyRisks.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        : [];

      res.json({
        analysis: {
          isHazardDetected: Boolean(parsed.isHazardDetected),
          detectedCategory,
          hazardTitle:
            typeof parsed.hazardTitle === 'string' && parsed.hazardTitle.trim()
              ? parsed.hazardTitle.trim()
              : 'Civic Hazard Assessment',
          severity,
          confidencePercent,
          summary:
            typeof parsed.summary === 'string' && parsed.summary.trim()
              ? parsed.summary.trim()
              : 'Visual assessment completed.',
          physicalObservations:
            physicalObservations.length > 0
              ? physicalObservations
              : ['Visual inspection completed on uploaded photograph.'],
          publicSafetyRisks:
            publicSafetyRisks.length > 0
              ? publicSafetyRisks
              : ['Verify site safety conditions during municipal inspection.'],
          recommendedDepartment:
            typeof parsed.recommendedDepartment === 'string' && parsed.recommendedDepartment.trim()
              ? parsed.recommendedDepartment.trim()
              : `${city} Municipal Corporation — Ward Engineering Cell`,
          recommendedActionWindow:
            typeof parsed.recommendedActionWindow === 'string' &&
            parsed.recommendedActionWindow.trim()
              ? parsed.recommendedActionWindow.trim()
              : 'Inspect and schedule remediation based on ward priority',
        },
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      const safeMessage = rawMessage.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');

      if (isQuotaError(safeMessage)) {
        console.warn('Gemini Vision /api/analyze rate limit reached.');
        res.status(429).json({
          error: 'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }

      console.error('Gemini Vision /api/analyze error:', safeMessage);

      if (
        safeMessage.includes('API_KEY_INVALID') ||
        safeMessage.includes('PERMISSION_DENIED') ||
        safeMessage.includes('403')
      ) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (safeMessage.includes('NOT_FOUND') || safeMessage.includes('404')) {
        res.status(502).json({
          error: 'Gemini Vision model is temporarily unavailable.',
        });
        return;
      }

      res.status(502).json({
        error: 'Gemini Vision analysis could not complete. Please try again.',
      });
    }
  });

  // Google Search Grounding: Real-time municipal portals, helplines & street advisories
  app.post('/api/grounding/search', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const city = sanitizeText(body?.city, 80) || 'Bengaluru';
    const ward = sanitizeText(body?.ward, 120);
    const category = sanitizeText(body?.category, 60) || 'pothole';
    const streetAddress = sanitizeText(body?.streetAddress, 200);

    const cacheKey = `search:${city}:${ward}:${category}:${streetAddress}`;
    const cached = getCachedGrounding(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch {
      res.json(buildSearchDirectoryFallback(city, ward, category, streetAddress));
      return;
    }

    try {
      const prompt = [
        `Look up official civic grievance reporting portals, emergency municipal helpline numbers, and recent road/utility safety advisories in ${city}, India`,
        ward ? `specifically for ${ward}` : '',
        streetAddress ? `near ${streetAddress}` : '',
        `for handling a "${category}" street hazard.`,
        'Provide concise bullet points with verified official portal names, helpline numbers, and escalation steps.',
      ]
        .filter(Boolean)
        .join(' ');

      const response = await generateWithQuotaFallback(ai, (model) => ({
        model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      }));

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for (const chunk of chunks) {
        const uri = chunk.web?.uri?.trim();
        const title = chunk.web?.title?.trim() || 'Municipal & Public Source';
        if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({ title, uri });
        }
      }

      const payload = {
        summaryMarkdown: (response.text ?? '').trim() || 'Live search advisory retrieved.',
        sources,
        isFallback: false,
      };
      setCachedGrounding(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      const safeMessage = rawMessage.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
      if (isQuotaError(safeMessage)) {
        console.warn('Gemini Search Grounding quota reached; serving verified municipal directory fallback.');
        res.json(buildSearchDirectoryFallback(city, ward, category, streetAddress));
        return;
      }
      console.warn('Gemini Search Grounding fallback activated:', safeMessage.slice(0, 180));
      res.json(buildSearchDirectoryFallback(city, ward, category, streetAddress));
    }
  });

  // Google Maps Grounding: Nearby ward offices, power sub-stations, hospitals & schools
  // Note: googleMaps tool MUST NOT use responseMimeType or responseSchema and MUST NOT combine with googleSearch.
  app.post('/api/grounding/maps', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const city = sanitizeText(body?.city, 80) || 'Bengaluru';
    const streetAddress = sanitizeText(body?.streetAddress, 200) || city;
    const category = sanitizeText(body?.category, 60) || 'civic hazard';
    const lat = typeof body?.lat === 'number' && Number.isFinite(body.lat) ? body.lat : 12.9716;
    const lng = typeof body?.lng === 'number' && Number.isFinite(body.lng) ? body.lng : 77.5946;

    const cacheKey = `maps:${city}:${category}:${lat.toFixed(3)}:${lng.toFixed(3)}`;
    const cached = getCachedGrounding(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch {
      res.json(buildMapsDirectoryFallback(city, streetAddress, category, lat, lng));
      return;
    }

    try {
      const prompt = [
        `Near ${streetAddress} in ${city}, India, find the nearest municipal corporation ward office,`,
        category === 'exposed-wires'
          ? 'electricity distribution sub-station or BESCOM/utility office,'
          : 'public works or civic service center,',
        'and any nearby hospitals, schools, or transit stations that may be affected by this street hazard.',
        'Summarize why proximity matters for repair priority.',
      ].join(' ');

      const response = await generateWithQuotaFallback(ai, (model) => ({
        model,
        contents: prompt,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: lat,
                longitude: lng,
              },
            },
          },
        },
      }));

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const places: Array<{ title: string; uri: string; reviewSnippets: string[] }> = [];
      const seenUris = new Set<string>();

      for (const chunk of chunks) {
        const mapsData = (chunk as {
          maps?: {
            uri?: string;
            title?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{ content?: string } | string>;
            };
          };
        }).maps;

        const uri = mapsData?.uri?.trim();
        const title = mapsData?.title?.trim() || 'View Location on Google Maps';
        if (uri && /^https?:\/\//i.test(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          const rawSnippets = mapsData?.placeAnswerSources?.reviewSnippets ?? [];
          const reviewSnippets = rawSnippets
            .map((s) => (typeof s === 'string' ? s : s?.content ?? ''))
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 2);
          places.push({ title, uri, reviewSnippets });
        }
      }

      const payload = {
        summaryMarkdown: (response.text ?? '').trim() || 'Nearby civic facilities retrieved.',
        places,
        isFallback: false,
      };
      setCachedGrounding(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      const safeMessage = rawMessage.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
      if (isQuotaError(safeMessage)) {
        console.warn('Gemini Maps Grounding quota reached; serving Google Maps search link fallback.');
        res.json(buildMapsDirectoryFallback(city, streetAddress, category, lat, lng));
        return;
      }
      console.warn('Gemini Maps Grounding fallback activated:', safeMessage.slice(0, 180));
      res.json(buildMapsDirectoryFallback(city, streetAddress, category, lat, lng));
    }
  });

  // Reverse Geocoding: Resolves GPS coordinates (lat, lng) into city, ward, and street address
  app.post('/api/reverse-geocode', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const lat = typeof body?.lat === 'number' ? body.lat : Number(body?.lat);
    const lng = typeof body?.lng === 'number' ? body.lng : Number(body?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Valid WGS84 latitude and longitude are required.' });
      return;
    }

    const cacheKey = `revgeo:${lat.toFixed(4)}:${lng.toFixed(4)}`;
    const cached = getCachedGrounding<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const rawMapsApiKey = (
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      ''
    )
      .trim()
      .replace(/^['"]|['"]$/g, '');
    const mapsApiKey =
      rawMapsApiKey && rawMapsApiKey !== 'MY_GOOGLE_MAPS_API_KEY' ? rawMapsApiKey : '';

    // Tier 1: Google Maps Geocoding API v4 (server-side to avoid browser CORS)
    if (mapsApiKey) {
      try {
        const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
        url.searchParams.set('location.latitude', String(lat));
        url.searchParams.set('location.longitude', String(lng));
        url.searchParams.set('languageCode', 'en');

        const gmpRes = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': mapsApiKey,
            'X-Goog-FieldMask':
              'results.placeId,results.formattedAddress,results.addressComponents',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
          signal: AbortSignal.timeout(5000),
        });

        if (gmpRes.ok) {
          const data = (await gmpRes.json()) as {
            results?: Array<{
              formattedAddress?: string;
              addressComponents?: Array<{
                longText?: string;
                shortText?: string;
                types?: string[];
              }>;
            }>;
          };

          const first = data.results?.[0];
          const components = first?.addressComponents ?? [];
          const findComp = (...targetTypes: string[]) =>
            components.find((c) => c.types?.some((t) => targetTypes.includes(t)))?.longText?.trim();

          const city =
            findComp('locality') ||
            findComp('postal_town') ||
            findComp('administrative_area_level_2') ||
            findComp('administrative_area_level_3') ||
            null;
          const state = findComp('administrative_area_level_1');
          const ward =
            findComp('sublocality_level_1') ||
            findComp('sublocality') ||
            findComp('neighborhood');
          const streetNumber = findComp('street_number');
          const route = findComp('route');
          const streetAddress = [streetNumber, route].filter(Boolean).join(' ').trim() || undefined;

          if (city) {
            const payload = {
              city,
              state,
              ward,
              streetAddress,
              formattedAddress: first?.formattedAddress,
              source: 'google-geocoding',
            };
            setCachedGrounding(cacheKey, payload);
            res.json(payload);
            return;
          }
        }
      } catch (err) {
        console.warn(
          'Google Geocoding fallback to Nominatim:',
          err instanceof Error ? err.message : String(err)
        );
      }
    }

    // Tier 2: OpenStreetMap Nominatim reverse geocoding
    try {
      const nomUrl = new URL('https://nominatim.openstreetmap.org/reverse');
      nomUrl.searchParams.set('format', 'jsonv2');
      nomUrl.searchParams.set('lat', String(lat));
      nomUrl.searchParams.set('lon', String(lng));
      nomUrl.searchParams.set('addressdetails', '1');
      nomUrl.searchParams.set('accept-language', 'en');

      const nomRes = await fetch(nomUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent': 'CivicEye/1.0 (civic-hazard-reporting)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (nomRes.ok) {
        const nomData = (await nomRes.json()) as {
          display_name?: string;
          address?: Record<string, string | undefined>;
        };
        const addr = nomData.address ?? {};
        const rawCity =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.city_district ||
          addr.state_district ||
          addr.county ||
          null;
        const cleanCity = rawCity
          ? rawCity.replace(/\s+(District|Taluk|Tehsil|Subdivision)$/i, '').trim()
          : null;
        const ward =
          addr.suburb || addr.neighbourhood || addr.quarter || addr.residential || undefined;
        const streetAddress =
          [addr.road, addr.suburb].filter(Boolean).join(', ').trim() || undefined;

        if (cleanCity) {
          const payload = {
            city: cleanCity,
            state: addr.state,
            ward,
            streetAddress,
            formattedAddress: nomData.display_name,
            source: 'nominatim',
          };
          setCachedGrounding(cacheKey, payload);
          res.json(payload);
          return;
        }
      }
    } catch (err) {
      console.warn(
        'Nominatim reverse geocoding unavailable:',
        err instanceof Error ? err.message : String(err)
      );
    }

    res.json({ city: null, source: 'none' });
  });

  // Live All-India City & Town Search via OpenStreetMap Nominatim (cached 15 min)
  app.get('/api/cities/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2) {
      res.json({ cities: [] });
      return;
    }

    const sanitizedQuery = rawQuery.slice(0, 80);
    const cacheKey = `citysearch:${sanitizedQuery.toLowerCase()}`;
    const cached = getCachedGrounding<{
      cities: Array<{ name: string; state: string; lat: number; lng: number }>;
    }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const searchUrl = new URL('https://nominatim.openstreetmap.org/search');
      searchUrl.searchParams.set('q', sanitizedQuery);
      searchUrl.searchParams.set('countrycodes', 'in');
      searchUrl.searchParams.set('format', 'jsonv2');
      searchUrl.searchParams.set('addressdetails', '1');
      searchUrl.searchParams.set('limit', '12');
      searchUrl.searchParams.set('accept-language', 'en');

      const nomRes = await fetch(searchUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent': 'CivicEye/1.0 (civic-hazard-reporting)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });

      if (!nomRes.ok) {
        res.json({ cities: [] });
        return;
      }

      const rawItems = (await nomRes.json()) as Array<{
        name?: string;
        lat?: string;
        lon?: string;
        type?: string;
        addresstype?: string;
        address?: Record<string, string | undefined>;
      }>;

      const ALLOWED_PLACE_TYPES = new Set([
        'city',
        'town',
        'village',
        'municipality',
        'administrative',
        'suburb',
        'city_district',
        'district',
        'county',
        'state_district',
        'hamlet',
      ]);

      const seen = new Set<string>();
      const cities: Array<{ name: string; state: string; lat: number; lng: number }> = [];

      for (const item of rawItems) {
        const typeKey = (item.addresstype || item.type || '').toLowerCase();
        if (typeKey && !ALLOWED_PLACE_TYPES.has(typeKey)) continue;

        const addr = item.address ?? {};
        const rawName =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          item.name ||
          addr.suburb ||
          addr.state_district ||
          '';
        const cleanName = rawName
          .replace(/\s+(District|Taluk|Tehsil|Subdivision)$/i, '')
          .trim();
        const state = (addr.state || addr.region || 'India').trim();
        const lat = Number(item.lat);
        const lng = Number(item.lon);

        if (!cleanName || cleanName.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          continue;
        }

        const dedupeKey = `${cleanName.toLowerCase()}|${state.toLowerCase()}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        cities.push({
          name: cleanName,
          state,
          lat: Number(lat.toFixed(4)),
          lng: Number(lng.toFixed(4)),
        });
      }

      const payload = { cities };
      setCachedGrounding(cacheKey, payload);
      res.json(payload);
    } catch {
      res.json({ cities: [] });
    }
  });

  // Get newly submitted hazard reports from this server session
  app.get('/api/hazards', (_req, res) => {
    res.json({ reports: submittedReports });
  });

  // Save a newly submitted hazard report in memory
  app.post('/api/hazards', (req, res) => {
    const report = req.body as Record<string, unknown> | undefined;
    if (!report || typeof report.id !== 'string' || typeof report.title !== 'string') {
      res.status(400).json({ error: 'Invalid hazard report payload' });
      return;
    }

    submittedReports.unshift(report);
    res.status(201).json({ saved: true, report });
  });

  if (!isProduction) {
    // Development mode: mount Vite middleware so frontend + API run together on port 3000
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: serve built static files from /dist
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicEye server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CivicEye server:', err);
  process.exit(1);
});

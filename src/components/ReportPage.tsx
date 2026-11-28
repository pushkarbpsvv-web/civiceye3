import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  FEATURED_PHOTO_CATEGORIES,
  HAZARD_CATEGORIES,
  INDIAN_CITY_DIRECTORY,
  getCityInfo,
} from '../data/sampleHazards';
import {
  GeolocationLookupError,
  detectCurrentBrowserLocation,
  formatCoordinatesLabel,
  parseCoordinatesInput,
  reverseGeocodeCoordinates,
} from '../lib/location';
import type { HazardCategory, ReportDraft } from '../types/hazard';
import { CityCombobox, type CitySelection } from './CityCombobox';
import { HazardPhoto } from './HazardPhoto';

interface ReportPageProps {
  draft: ReportDraft;
  onUpdateDraft: (updater: (prev: ReportDraft) => ReportDraft) => void;
  onRunAnalysis: () => Promise<void>;
}

interface GeoFeedback {
  tone: 'detecting' | 'success' | 'timeout' | 'error';
  message: string;
}

/**
 * Downscales large phone camera uploads cleanly to <=1440px JPEG
 * so Gemini Vision receives crisp imagery with fast upload times.
 */
function resizeImageFileToDataUrl(file: File, maxDimension = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Unexpected file read result.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(reader.result as string);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension && file.size < 2 * 1024 * 1024) {
          resolve(reader.result as string);
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function ReportPage({ draft, onUpdateDraft, onRunAnalysis }: ReportPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isDetectingGeo, setIsDetectingGeo] = useState(false);
  const [geoFeedback, setGeoFeedback] = useState<GeoFeedback | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const gpsEnabled = draft.coordinateSource === 'gps' || isDetectingGeo;

  const activeCityInfo = useMemo(
    () => getCityInfo(draft.city, draft.cityLat ?? draft.lat, draft.cityLng ?? draft.lng),
    [draft.city, draft.cityLat, draft.cityLng, draft.lat, draft.lng]
  );

  useEffect(() => {
    if (!isAnalyzing) {
      setAnalysisProgress(0);
      return;
    }

    setAnalysisProgress(18);
    const t1 = window.setTimeout(() => setAnalysisProgress(52), 650);
    const t2 = window.setTimeout(() => setAnalysisProgress(78), 1700);
    const t3 = window.setTimeout(() => setAnalysisProgress(92), 3400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isAnalyzing]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Live camera access is not supported in this browser. Please upload a photo or pick a sample image below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera permission was denied or no camera device was found. You can still upload an image file or select a sample street photo.'
      );
    }
  };

  const capturePhotoFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onUpdateDraft((prev) => ({
      ...prev,
      imageUrl: dataUrl,
      imageName: `camera_capture_${Date.now()}.jpg`,
      selectedCategory: 'auto',
    }));
    setValidationError(null);
    stopCamera();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      onUpdateDraft((prev) => ({
        ...prev,
        imageUrl: dataUrl,
        imageName: file.name,
        selectedCategory: 'auto',
      }));
      setValidationError(null);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to load the selected image.'
      );
    }
  };

  const handleCityTypingChange = (value: string) => {
    if (validationError) setValidationError(null);
    const trimmed = value.trim();
    const match = INDIAN_CITY_DIRECTORY.find(
      (entry) => entry.name.toLowerCase() === trimmed.toLowerCase()
    );
    onUpdateDraft((prev) => ({
      ...prev,
      city: value,
      citySource: match ? 'preset' : 'manual',
      cityLat: match?.lat,
      cityLng: match?.lng,
    }));
  };

  const handleSelectCity = (selection: CitySelection) => {
    if (validationError) setValidationError(null);
    if (selection.source === 'all') return;
    onUpdateDraft((prev) => ({
      ...prev,
      city: selection.name,
      citySource: selection.source === 'preset' ? 'preset' : 'manual',
      cityLat: selection.lat,
      cityLng: selection.lng,
    }));
  };

  const handleDetectLocation = async () => {
    if (isDetectingGeo) return;
    setValidationError(null);
    setIsDetectingGeo(true);
    setGeoFeedback({
      tone: 'detecting',
      message: 'Turning on GPS and detecting your current city & coordinates...',
    });

    try {
      const result = await detectCurrentBrowserLocation({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
      const formatted = formatCoordinatesLabel(result.lat, result.lng);

      onUpdateDraft((prev) => ({
        ...prev,
        lat: result.lat,
        lng: result.lng,
        coordinatesLabel: formatted,
        coordinateSource: 'gps',
        gpsAccuracyMeters: result.accuracyMeters,
      }));

      const geo = await reverseGeocodeCoordinates(result.lat, result.lng);
      const detectedCity = geo.city?.trim() || null;

      if (detectedCity) {
        onUpdateDraft((prev) => ({
          ...prev,
          city: detectedCity,
          citySource: 'gps',
          cityLat: result.lat,
          cityLng: result.lng,
          ward: prev.ward.trim() ? prev.ward : (geo.ward ?? ''),
          streetAddress: prev.streetAddress.trim()
            ? prev.streetAddress
            : (geo.streetAddress ?? ''),
          lat: result.lat,
          lng: result.lng,
          coordinatesLabel: formatted,
          coordinateSource: 'gps',
          gpsAccuracyMeters: result.accuracyMeters,
        }));
      }

      const accuracySuffix =
        typeof result.accuracyMeters === 'number'
          ? ` (±${result.accuracyMeters} m accuracy)`
          : '';
      const citySummary = detectedCity
        ? ` City automatically selected: ${detectedCity}${geo.state ? `, ${geo.state}` : ''}.`
        : ' Could not resolve city name automatically — please select or type your city above.';

      setGeoFeedback({
        tone: 'success',
        message: `GPS location detected${accuracySuffix}: ${formatted}.${citySummary}`,
      });
    } catch (err) {
      const code = err instanceof GeolocationLookupError ? err.code : 'UNKNOWN';
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to detect your GPS location. Please enter coordinates manually.';

      setGeoFeedback({
        tone: code === 'TIMEOUT' ? 'timeout' : 'error',
        message,
      });
    } finally {
      setIsDetectingGeo(false);
    }
  };

  const handleToggleGps = () => {
    if (isDetectingGeo || isAnalyzing) return;
    if (draft.coordinateSource === 'gps') {
      setGeoFeedback(null);
      onUpdateDraft((prev) => ({
        ...prev,
        coordinatesLabel: '',
        lat: undefined,
        lng: undefined,
        coordinateSource: 'unset',
        gpsAccuracyMeters: undefined,
        citySource: prev.citySource === 'gps' ? 'preset' : prev.citySource,
      }));
      return;
    }
    void handleDetectLocation();
  };

  const handleCoordinatesInputChange = (value: string) => {
    if (validationError) setValidationError(null);
    if (geoFeedback) setGeoFeedback(null);

    const parsed = parseCoordinatesInput(value);
    onUpdateDraft((prev) => ({
      ...prev,
      coordinatesLabel: value,
      lat: parsed?.lat,
      lng: parsed?.lng,
      coordinateSource: value.trim() ? 'manual' : 'unset',
      gpsAccuracyMeters: undefined,
    }));
  };

  const handleSubmitForAnalysis = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.imageUrl) {
      setValidationError('Please capture a photo, upload an image, or pick a sample street photo.');
      return;
    }
    if (draft.city.trim().length < 2) {
      setValidationError('Please select or enter a valid city or town name (at least 2 characters).');
      return;
    }
    if (!draft.streetAddress.trim()) {
      setValidationError('Please enter a nearby street name or landmark.');
      return;
    }
    if (draft.coordinatesLabel.trim() && !parseCoordinatesInput(draft.coordinatesLabel)) {
      setValidationError(
        'Please enter valid latitude and longitude (e.g. 12.9716, 77.5946), turn on GPS, or clear the coordinates field.'
      );
      return;
    }

    setValidationError(null);
    setIsAnalyzing(true);
    try {
      await onRunAnalysis();
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'Failed to reach Gemini Vision AI. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <form onSubmit={handleSubmitForAnalysis} className="space-y-8 pb-10">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9E2F10]">
            Step 1 of 3 · Field Evidence &amp; Location
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[#14181F]">
            Report a Civic Hazard
          </h1>
          <p className="text-sm sm:text-base text-[#464E5B] max-w-2xl leading-relaxed">
            Upload a street photograph or capture one live. Gemini Vision inspects the scene to
            classify the hazard, estimate severity, and draft a complaint for your review.
          </p>
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080] shrink-0">
          <span className="text-[#9E2F10] font-bold">*</span> Required before AI triage
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Photo Upload, Live Camera & Quick Samples */}
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                01
              </span>
              <h2 className="font-display font-semibold text-base sm:text-lg text-[#14181F] truncate">
                Hazard Photograph <span className="text-[#9E2F10]">*</span>
              </h2>
            </div>

            {draft.imageUrl && !cameraActive ? (
              <button
                type="button"
                onClick={() =>
                  onUpdateDraft((prev) => ({ ...prev, imageUrl: '', imageName: '' }))
                }
                className="text-xs font-semibold text-[#464E5B] hover:text-[#14181F] inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg hover:bg-[#EFECE4] transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear photo</span>
              </button>
            ) : (
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080] shrink-0">
                Required
              </span>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Live Camera Viewfinder / Photo Preview / Upload Dropzone */}
            {cameraActive ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden bg-[#14181F] aspect-[4/3] border border-[#C9C2B4]">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={capturePhotoFromCamera}
                    className="flex-1 min-h-[44px] px-4 py-2.5 bg-[#D9481E] hover:bg-[#B83914] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Capture Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[44px] px-4 py-2.5 bg-[#EFECE4] hover:bg-[#E2DDD3] text-[#14181F] text-sm font-semibold rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : draft.imageUrl ? (
              <div className="space-y-2.5">
                <div className="relative rounded-xl overflow-hidden border border-[#E2DDD3] bg-[#EFECE4] aspect-[4/3]">
                  <HazardPhoto
                    src={draft.imageUrl}
                    alt="Selected civic hazard preview"
                    title="Selected hazard photo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#E2DDD3] flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#14181F] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D9481E]" aria-hidden="true" />
                    <span>Photo ready</span>
                  </span>
                  <span className="font-mono text-[#667080] truncate">
                    {draft.imageName || 'street_hazard_photo.jpg'}
                  </span>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
                className="border-2 border-dashed border-[#C9C2B4] hover:border-[#D9481E] bg-[#FCFBF8] hover:bg-[#FDF0EB]/40 rounded-xl p-8 text-center cursor-pointer transition-colors space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E]"
              >
                <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] mx-auto flex items-center justify-center text-[#14181F]">
                  <Upload className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#14181F]">
                    Tap to upload a street hazard photo
                  </p>
                  <p className="text-xs text-[#667080]">
                    Supports JPG, PNG, or WebP from your phone gallery or computer
                  </p>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload hazard photograph"
            />

            {/* Upload & Live Camera Buttons */}
            {!cameraActive && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2.5 bg-[#14181F] hover:bg-[#2A313D] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{draft.imageUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                </button>

                <button
                  type="button"
                  onClick={startCamera}
                  className="min-h-[44px] px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0 text-[#464E5B]" aria-hidden="true" />
                  <span>Open Camera</span>
                </button>
              </div>
            )}

            {cameraError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FEF7DF] border border-[#E5C97B] text-xs text-[#7C4D07] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8F5908]" aria-hidden="true" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Quick Sample Street Photos for Easy Testing */}
            <div className="pt-4 border-t border-[#E2DDD3] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#14181F]">
                  Try a sample Indian street photo
                </p>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#667080]">
                  Test mode
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {FEATURED_PHOTO_CATEGORIES.map((cat) => {
                  const isSelected = draft.imageUrl === cat.sampleImage;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        stopCamera();
                        onUpdateDraft((prev) => ({
                          ...prev,
                          imageUrl: cat.sampleImage,
                          imageName: `${cat.id}_sample.jpg`,
                          selectedCategory: 'auto',
                        }));
                        setValidationError(null);
                      }}
                      title={`Test AI Vision on sample ${cat.label} photo`}
                      className={`group text-left rounded-xl overflow-hidden border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E] ${
                        isSelected
                          ? 'border-[#D9481E] bg-[#FDF0EB]'
                          : 'border-[#E2DDD3] bg-[#FCFBF8] hover:border-[#C9C2B4]'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full bg-[#EFECE4] overflow-hidden">
                        <HazardPhoto
                          src={cat.sampleImage}
                          alt={cat.label}
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#D9481E] text-white flex items-center justify-center">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`block px-1.5 py-1 text-[10px] font-medium truncate text-center ${
                          isSelected ? 'text-[#9E2F10] font-semibold' : 'text-[#464E5B]'
                        }`}
                      >
                        {cat.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Category, City, Ward, Address & AI Submission */}
        <section className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl">
          <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] rounded-t-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                02
              </span>
              <h2 className="font-display font-semibold text-base sm:text-lg text-[#14181F] truncate">
                Hazard Type &amp; Location
              </h2>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080] shrink-0">
              Ward Routing
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Hazard Type Selector */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="block text-sm font-semibold text-[#14181F]">
                  Hazard Category
                </label>
                <span className="text-xs text-[#667080]">
                  Default: Auto-Detect with Gemini AI
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDraft((prev) => ({ ...prev, selectedCategory: 'auto' }))
                  }
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    draft.selectedCategory === 'auto'
                      ? 'bg-[#14181F] text-white border-[#14181F]'
                      : 'bg-[#FFFFFF] text-[#464E5B] border-[#C9C2B4] hover:bg-[#EFECE4]'
                  }`}
                >
                  Auto-Detect (Gemini AI)
                </button>
                {HAZARD_CATEGORIES.map((cat) => {
                  const active = draft.selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        onUpdateDraft((prev) => ({
                          ...prev,
                          selectedCategory: cat.id as HazardCategory,
                        }))
                      }
                      className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#D9481E] text-white border-[#D9481E]'
                          : 'bg-[#FFFFFF] text-[#464E5B] border-[#C9C2B4] hover:bg-[#EFECE4]'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Indian City (Searchable / Any City + GPS Auto-Select) & Ward */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="city-input" className="block text-sm font-semibold text-[#14181F]">
                    City / Town <span className="text-[#9E2F10]">*</span>
                  </label>
                  {draft.citySource === 'gps' && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] font-semibold">
                      GPS Selected
                    </span>
                  )}
                </div>

                <CityCombobox
                  id="city-input"
                  value={draft.city}
                  onSelect={handleSelectCity}
                  onTypingChange={handleCityTypingChange}
                  required
                  placeholder="Search or type any Indian city or town..."
                />

                <p className="text-[11px] text-[#667080]">
                  Browse {INDIAN_CITY_DIRECTORY.length}+ Indian cities A–Z, search any town in
                  India, or turn on GPS below.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ward-input" className="block text-sm font-semibold text-[#14181F]">
                  Municipal Ward <span className="font-normal text-[#667080]">(Optional)</span>
                </label>
                <input
                  id="ward-input"
                  type="text"
                  value={draft.ward}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, ward: e.target.value }))
                  }
                  placeholder={`e.g. ${activeCityInfo.defaultWard}`}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                />
              </div>
            </div>

            {/* Street / Landmark */}
            <div className="space-y-1.5">
              <label htmlFor="street-input" className="block text-sm font-semibold text-[#14181F]">
                Street Name &amp; Nearby Landmark <span className="text-[#9E2F10]">*</span>
              </label>
              <input
                id="street-input"
                type="text"
                required
                value={draft.streetAddress}
                onChange={(e) => {
                  if (validationError) setValidationError(null);
                  onUpdateDraft((prev) => ({ ...prev, streetAddress: e.target.value }));
                }}
                placeholder="e.g. 12th Main Road opposite Metro Pillar 48"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
              />
            </div>

            {/* GPS Toggle & Coordinates */}
            <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#9E2F10] shrink-0" aria-hidden="true" />
                  <label htmlFor="coords-input" className="block text-sm font-semibold text-[#14181F]">
                    GPS Auto-Location &amp; Coordinates
                  </label>
                  {draft.coordinateSource === 'gps' && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] font-semibold">
                      GPS On
                    </span>
                  )}
                  {draft.coordinateSource === 'manual' && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#EFECE4] text-[#464E5B] border border-[#E2DDD3] font-semibold">
                      Manual
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={gpsEnabled}
                    onClick={handleToggleGps}
                    disabled={isDetectingGeo || isAnalyzing}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border transition-colors disabled:opacity-60 ${
                      gpsEnabled
                        ? 'bg-[#065F46] text-white border-[#065F46]'
                        : 'bg-[#FFFFFF] text-[#14181F] border-[#C9C2B4] hover:bg-[#EFECE4]'
                    }`}
                  >
                    <span
                      className={`w-7 h-4 rounded-full p-0.5 transition-colors inline-flex items-center ${
                        gpsEnabled ? 'bg-[#34D399]' : 'bg-[#C9C2B4]'
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`w-3 h-3 rounded-full bg-white transition-transform ${
                          gpsEnabled ? 'translate-x-3' : 'translate-x-0'
                        }`}
                      />
                    </span>
                    <span>{gpsEnabled ? 'GPS On' : 'Turn On GPS'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDetectLocation()}
                    disabled={isDetectingGeo || isAnalyzing}
                    className="text-xs font-semibold text-[#9E2F10] hover:text-[#D9481E] inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg bg-[#FDF0EB] hover:bg-[#FCE2D8] border border-[#F2B59D] transition-colors disabled:opacity-60"
                  >
                    {isDetectingGeo ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{isDetectingGeo ? 'Detecting...' : 'Detect My Location'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="coords-input"
                  type="text"
                  value={draft.coordinatesLabel}
                  onChange={(e) => handleCoordinatesInputChange(e.target.value)}
                  placeholder='Turn on GPS to auto-select your city, or enter lat, lng (e.g. 26.9124, 75.7873)'
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:font-sans placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                />
                {draft.coordinatesLabel && (
                  <button
                    type="button"
                    onClick={() => handleCoordinatesInputChange('')}
                    disabled={isDetectingGeo || isAnalyzing}
                    className="text-xs font-medium text-[#667080] hover:text-[#14181F] min-h-[42px] px-3 rounded-xl border border-[#E2DDD3] bg-[#FFFFFF] hover:bg-[#EFECE4] transition-colors disabled:opacity-50 shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              {geoFeedback ? (
                <div
                  role={geoFeedback.tone === 'error' || geoFeedback.tone === 'timeout' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={`text-xs rounded-lg px-3 py-2 border flex items-start gap-2 ${
                    geoFeedback.tone === 'success'
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : geoFeedback.tone === 'detecting'
                        ? 'bg-[#FDF0EB] border-[#F2B59D] text-[#9E2F10]'
                        : geoFeedback.tone === 'timeout'
                          ? 'bg-[#FEF7DF] border-[#E5C97B] text-[#7C4D07]'
                          : 'bg-[#FDECEC] border-[#E5A4A4] text-[#7F1D1D]'
                  }`}
                >
                  {geoFeedback.tone === 'detecting' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                  ) : geoFeedback.tone === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{geoFeedback.message}</span>
                </div>
              ) : (
                <p className="text-[11px] text-[#667080]">
                  Turning on GPS detects your live coordinates and automatically selects your city
                  and ward. If left blank, the pin defaults to the selected city center.
                </p>
              )}
            </div>

            {/* Citizen Notes */}
            <div className="space-y-1.5">
              <label htmlFor="notes-input" className="block text-sm font-semibold text-[#14181F]">
                Additional Context <span className="font-normal text-[#667080]">(Optional)</span>
              </label>
              <textarea
                id="notes-input"
                rows={3}
                value={draft.citizenNotes}
                onChange={(e) =>
                  onUpdateDraft((prev) => ({ ...prev, citizenNotes: e.target.value }))
                }
                placeholder="Mention traffic impact, nearby school/hospital, or waterlogging risk..."
                className="w-full px-3 py-2.5 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
              />
            </div>

            {validationError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#E5A4A4] text-xs sm:text-sm text-[#7F1D1D] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#991B1B]" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            {isAnalyzing && (
              <div
                aria-live="polite"
                className="p-4 rounded-xl bg-[#FDF0EB] border border-[#F2B59D] space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#14181F]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#D9481E] shrink-0" aria-hidden="true" />
                    <span>
                      {analysisProgress < 45
                        ? 'Uploading street photograph...'
                        : analysisProgress < 75
                          ? 'Inspecting hazard & severity with Gemini Vision AI...'
                          : 'Preparing municipal department routing...'}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                    {analysisProgress}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="AI hazard analysis progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={analysisProgress}
                  className="w-full h-2.5 bg-[#FFFFFF] border border-[#F2B59D] rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-[#D9481E] rounded-full transition-[width] duration-500 ease-out"
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
                  <span className={analysisProgress >= 18 ? 'text-[#9E2F10] font-semibold' : 'text-[#667080]'}>
                    1. Image Upload
                  </span>
                  <span className={analysisProgress >= 52 ? 'text-[#9E2F10] font-semibold' : 'text-[#667080]'}>
                    2. AI Vision Triage
                  </span>
                  <span className={analysisProgress >= 78 ? 'text-[#9E2F10] font-semibold' : 'text-[#667080]'}>
                    3. Ward Routing
                  </span>
                </div>
              </div>
            )}

            {!isAnalyzing && (
              <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] text-xs text-[#464E5B] space-y-1">
                <p className="font-semibold text-[#14181F]">What happens after you submit</p>
                <p className="leading-relaxed">
                  Gemini Vision analyzes your photograph and drafts severity, safety risks, and
                  municipal routing. You can review or override every AI field before printing a
                  complaint letter or pinning it to the public map.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing}
              className="w-full min-h-[48px] px-6 py-3 bg-[#D9481E] hover:bg-[#B83914] disabled:bg-[#E29076] disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Analyzing Report...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                  <span>Analyze Hazard with AI</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}

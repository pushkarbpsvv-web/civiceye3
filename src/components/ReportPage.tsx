import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Loader2,
  LocateFixed,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  CITY_MUNICIPAL_CORPS,
  FEATURED_PHOTO_CATEGORIES,
  HAZARD_CATEGORIES,
  INDIAN_CITIES,
} from '../data/sampleHazards';
import type { HazardCategory, IndianCity, ReportDraft } from '../types/hazard';
import { HazardPhoto } from './HazardPhoto';

interface ReportPageProps {
  draft: ReportDraft;
  onUpdateDraft: (updater: (prev: ReportDraft) => ReportDraft) => void;
  onRunAnalysis: () => Promise<void>;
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
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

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

  const handleCityChange = (city: IndianCity) => {
    const info = CITY_MUNICIPAL_CORPS[city];
    onUpdateDraft((prev) => ({
      ...prev,
      city,
      ward: info.defaultWard,
      coordinatesLabel: info.sampleCoords,
    }));
  };

  const handleDetectLocation = () => {
    setGeoStatus('Checking GPS coordinates...');
    if (!navigator.geolocation) {
      setGeoStatus('GPS unavailable in browser — using sample ward coordinates.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(4);
        const lng = position.coords.longitude.toFixed(4);
        onUpdateDraft((prev) => ({
          ...prev,
          coordinatesLabel: `${lat}° N, ${lng}° E`,
        }));
        setGeoStatus(`GPS locked: ${lat}° N, ${lng}° E`);
      },
      () => {
        const fallback = CITY_MUNICIPAL_CORPS[draft.city].sampleCoords;
        onUpdateDraft((prev) => ({
          ...prev,
          coordinatesLabel: fallback,
        }));
        setGeoStatus('Location permission skipped — filled sample city coordinates.');
      },
      { timeout: 6000 }
    );
  };

  const handleSubmitForAnalysis = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.imageUrl) {
      setValidationError('Please capture a photo, upload an image, or pick a sample street photo.');
      return;
    }
    if (!draft.streetAddress.trim()) {
      setValidationError('Please enter a nearby street name or landmark.');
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
      <div className="space-y-2">
        <p className="text-xs font-semibold text-orange-700">Step 1 of 3 · Evidence & Location</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Report a Civic Hazard
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
          Upload any street photo or take one with your camera. Gemini Vision AI inspects the image
          to identify potholes, exposed wires, garbage dumps, broken streetlights, or open
          manholes and determines severity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Photo Upload & Camera Capture */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display font-semibold text-lg text-slate-900">
              1. Hazard Photograph
            </h2>
            {draft.imageUrl && !cameraActive && (
              <button
                type="button"
                onClick={() =>
                  onUpdateDraft((prev) => ({ ...prev, imageUrl: '', imageName: '' }))
                }
                className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 min-h-[36px] px-2"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear photo</span>
              </button>
            )}
          </div>

          {/* Live Camera Viewfinder */}
          {cameraActive ? (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-[4/3] border border-slate-300">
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
                  className="flex-1 min-h-[44px] px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[44px] px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : draft.imageUrl ? (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                <HazardPhoto
                  src={draft.imageUrl}
                  alt="Selected civic hazard preview"
                  title="Selected hazard photo"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs text-slate-500 font-mono truncate">
                Attached: {draft.imageName || 'street_hazard_photo.jpg'}
              </p>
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
              className="border-2 border-dashed border-slate-300 hover:border-orange-400 bg-slate-50 rounded-xl p-8 text-center cursor-pointer transition-colors space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            >
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 mx-auto flex items-center justify-center text-slate-700">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Tap to upload a street hazard photo
                </p>
                <p className="text-xs text-slate-500">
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
                className="min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                onClick={startCamera}
                className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Open Camera</span>
              </button>
            </div>
          )}

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Quick Sample Street Photos for Easy Testing */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">
              Quick test: choose a sample Indian street photo
            </p>
            <div className="grid grid-cols-5 gap-2">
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
                    className={`relative rounded-lg overflow-hidden aspect-square border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                      isSelected ? 'border-orange-600' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <HazardPhoto
                      src={cat.sampleImage}
                      alt={cat.label}
                      className="w-full h-full object-cover"
                    />
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-orange-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Category, City, Ward & Address */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <h2 className="font-display font-semibold text-lg text-slate-900">
            2. Hazard Type & Location
          </h2>

          {/* Hazard Type Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-800">
              Hazard Category (or leave on Auto-Detect)
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateDraft((prev) => ({ ...prev, selectedCategory: 'auto' }))
                }
                className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  draft.selectedCategory === 'auto'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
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
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Indian City & Ward */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="city-select" className="block text-sm font-medium text-slate-800">
                City
              </label>
              <select
                id="city-select"
                value={draft.city}
                onChange={(e) => handleCityChange(e.target.value as IndianCity)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              >
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ward-input" className="block text-sm font-medium text-slate-800">
                Municipal Ward / Zone
              </label>
              <input
                id="ward-input"
                type="text"
                value={draft.ward}
                onChange={(e) =>
                  onUpdateDraft((prev) => ({ ...prev, ward: e.target.value }))
                }
                placeholder="e.g. Ward 112 · Domlur"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            </div>
          </div>

          {/* Street / Landmark */}
          <div className="space-y-1.5">
            <label htmlFor="street-input" className="block text-sm font-medium text-slate-800">
              Street Name & Nearby Landmark
            </label>
            <input
              id="street-input"
              type="text"
              value={draft.streetAddress}
              onChange={(e) =>
                onUpdateDraft((prev) => ({ ...prev, streetAddress: e.target.value }))
              }
              placeholder="e.g. 12th Main Road opposite Metro Pillar 48"
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          {/* GPS Coordinates */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="coords-input" className="block text-sm font-medium text-slate-800">
                Coordinates
              </label>
              <button
                type="button"
                onClick={handleDetectLocation}
                className="text-xs font-semibold text-orange-700 hover:text-orange-800 inline-flex items-center gap-1 min-h-[32px]"
              >
                <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Detect GPS</span>
              </button>
            </div>
            <input
              id="coords-input"
              type="text"
              value={draft.coordinatesLabel}
              onChange={(e) =>
                onUpdateDraft((prev) => ({ ...prev, coordinatesLabel: e.target.value }))
              }
              className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
            {geoStatus && <p className="text-xs text-slate-500">{geoStatus}</p>}
          </div>

          {/* Citizen Notes */}
          <div className="space-y-1.5">
            <label htmlFor="notes-input" className="block text-sm font-medium text-slate-800">
              Additional Context (Optional)
            </label>
            <textarea
              id="notes-input"
              rows={3}
              value={draft.citizenNotes}
              onChange={(e) =>
                onUpdateDraft((prev) => ({ ...prev, citizenNotes: e.target.value }))
              }
              placeholder="Mention traffic impact, nearby school/hospital, or waterlogging risk..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          {validationError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          {isAnalyzing && (
            <div
              aria-live="polite"
              className="p-4 rounded-xl bg-orange-50 border border-orange-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-orange-950">
                  <Loader2 className="w-4 h-4 animate-spin text-orange-600 shrink-0" aria-hidden="true" />
                  <span>
                    {analysisProgress < 45
                      ? 'Uploading street photograph...'
                      : analysisProgress < 75
                        ? 'Inspecting hazard & severity with Gemini Vision AI...'
                        : 'Preparing municipal department routing...'}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-orange-800 tabular-nums">
                  {analysisProgress}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="AI hazard analysis progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={analysisProgress}
                className="w-full h-2.5 bg-orange-100 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-orange-600 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${analysisProgress}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
                <span className={analysisProgress >= 18 ? 'text-orange-900' : 'text-slate-400'}>
                  1. Image Upload
                </span>
                <span className={analysisProgress >= 52 ? 'text-orange-900' : 'text-slate-400'}>
                  2. AI Vision Triage
                </span>
                <span className={analysisProgress >= 78 ? 'text-orange-900' : 'text-slate-400'}>
                  3. Ward Routing
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full min-h-[48px] px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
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
        </section>
      </div>
    </form>
  );
}

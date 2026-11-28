import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  HAZARD_CATEGORIES,
  SEVERITY_STYLES,
  getCategoryLabel,
  getRecommendedDepartment,
} from '../data/sampleHazards';
import type {
  HazardCategory,
  HazardReport,
  MapsGroundingResponse,
  PageId,
  SearchGroundingResponse,
  SeverityLevel,
} from '../types/hazard';
import { HazardPhoto } from './HazardPhoto';
import { SeverityBadge } from './SeverityBadge';

interface AnalysisPageProps {
  report: HazardReport;
  onUpdateReport: (updated: HazardReport) => void;
  onNavigate: (page: PageId) => void;
}

const SEVERITY_OPTIONS: Array<{ value: SeverityLevel; label: string }> = [
  { value: 'critical', label: 'Critical (Red)' },
  { value: 'high', label: 'High (Red)' },
  { value: 'medium', label: 'Medium (Yellow)' },
  { value: 'low', label: 'Low (Yellow)' },
];

/**
 * Safely splits plain/markdown-like lines into readable bullets/paragraphs without HTML injection.
 */
function renderSafeGroundingLines(markdown: string) {
  const lines = markdown
    .split('\n')
    .map((line) => line.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').trim())
    .filter(Boolean)
    .slice(0, 12);

  return (
    <div className="space-y-1.5 text-xs sm:text-sm text-[#464E5B] leading-relaxed">
      {lines.map((line, idx) => {
        const isBullet = /^[-*•]\s+/.test(line);
        const cleanText = isBullet ? line.replace(/^[-*•]\s+/, '') : line;
        return isBullet ? (
          <p key={idx} className="flex items-start gap-2">
            <span className="text-[#D9481E] font-bold shrink-0" aria-hidden="true">
              •
            </span>
            <span>{cleanText}</span>
          </p>
        ) : (
          <p key={idx}>{cleanText}</p>
        );
      })}
    </div>
  );
}

export function AnalysisPage({ report, onUpdateReport, onNavigate }: AnalysisPageProps) {
  const sevStyle = SEVERITY_STYLES[report.severity];
  const noHazardDetected = report.analysis.isHazardDetected === false;
  const clampedConfidence = Math.min(100, Math.max(0, report.analysis.confidencePercent));

  const [mapsData, setMapsData] = useState<MapsGroundingResponse | null>(null);
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);

  const [searchData, setSearchData] = useState<SearchGroundingResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Reset previously loaded grounding panels when switching to a different report
  useEffect(() => {
    setMapsData(null);
    setMapsError(null);
    setSearchData(null);
    setSearchError(null);
  }, [report.id]);

  const fetchMapsGrounding = useCallback(async () => {
    setMapsLoading(true);
    setMapsError(null);
    try {
      const res = await fetch('/api/grounding/maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: report.city,
          streetAddress: report.streetAddress,
          category: report.category,
          lat: report.lat,
          lng: report.lng,
        }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (MapsGroundingResponse & { error?: string })
        | null;

      if (!res.ok || !payload?.summaryMarkdown) {
        throw new Error(payload?.error || 'Could not load nearby civic facilities.');
      }

      setMapsData({
        summaryMarkdown: payload.summaryMarkdown,
        places: Array.isArray(payload.places) ? payload.places : [],
        isFallback: Boolean(payload.isFallback),
        notice: payload.notice,
      });
    } catch (err) {
      setMapsError(
        err instanceof Error ? err.message : 'Unable to reach Google Maps Grounding.'
      );
    } finally {
      setMapsLoading(false);
    }
  }, [report.city, report.streetAddress, report.category, report.lat, report.lng]);

  const fetchSearchGrounding = useCallback(async () => {
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await fetch('/api/grounding/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: report.city,
          ward: report.ward,
          category: report.category,
          streetAddress: report.streetAddress,
        }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (SearchGroundingResponse & { error?: string })
        | null;

      if (!res.ok || !payload?.summaryMarkdown) {
        throw new Error(payload?.error || 'Could not load official municipal portal details.');
      }

      setSearchData({
        summaryMarkdown: payload.summaryMarkdown,
        sources: Array.isArray(payload.sources) ? payload.sources : [],
        isFallback: Boolean(payload.isFallback),
        notice: payload.notice,
      });
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to reach Google Search Grounding.'
      );
    } finally {
      setSearchLoading(false);
    }
  }, [report.city, report.ward, report.category, report.streetAddress]);

  const handleOverrideCategory = (category: HazardCategory) => {
    const newDept = getRecommendedDepartment(report.city, category);
    onUpdateReport({
      ...report,
      category,
      title: `${getCategoryLabel(category)} Hazard on ${report.streetAddress}`,
      analysis: {
        ...report.analysis,
        detectedCategory: category,
        recommendedDepartment: newDept,
      },
    });
  };

  const handleOverrideSeverity = (severity: SeverityLevel) => {
    onUpdateReport({
      ...report,
      severity,
      analysis: {
        ...report.analysis,
        severity,
      },
    });
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9E2F10]">
            Step 2 of 3 · Automated AI Triage
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[#14181F]">
            AI Hazard Assessment
          </h1>
          <p className="text-sm text-[#464E5B]">
            Report ID{' '}
            <span className="font-mono text-[#14181F] font-semibold tabular-nums">
              {report.id}
            </span>{' '}
            · {report.ward} · {report.city}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#464E5B]" aria-hidden="true" />
          <span>Edit Photo / Location</span>
        </button>
      </div>

      {noHazardDetected && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FEF7DF] border border-[#E5C97B] flex items-start gap-3 text-sm text-[#7C4D07]"
        >
          <AlertTriangle className="w-5 h-5 text-[#8F5908] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-[#5A3604]">
              No clear street hazard detected in this image
            </p>
            <p className="text-xs sm:text-sm text-[#7C4D07]">
              Gemini Vision inspected the photograph and did not confirm a civic hazard. You can
              retake or upload a clearer photo, or manually adjust the category below if needed.
            </p>
          </div>
        </div>
      )}

      {/* Main Split: Visual Evidence vs. AI Findings & Citizen Review */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Section 1: Visual Evidence */}
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                01
              </span>
              <h2 className="font-display font-semibold text-sm sm:text-base text-[#14181F] truncate">
                Visual Evidence
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-[#464E5B] tabular-nums shrink-0">
              AI Confidence: {report.analysis.confidencePercent}%
            </span>
          </div>

          <div className="relative aspect-[4/3] bg-[#EFECE4]">
            <HazardPhoto
              src={report.imageUrl}
              alt={report.title}
              title={report.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-5 space-y-4 bg-[#FCFBF8] border-t border-[#E2DDD3]">
            {/* Confidence Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#464E5B]">
                  Automated visual confidence score
                </span>
                <span className="font-mono font-semibold text-[#14181F] tabular-nums">
                  {clampedConfidence}%
                </span>
              </div>
              <div
                aria-hidden="true"
                className="w-full h-2 bg-[#EFECE4] rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-[#14181F] rounded-full"
                  style={{ width: `${clampedConfidence}%` }}
                />
              </div>
              <p className="text-[11px] text-[#667080]">
                Model estimate only — not an independently verified field inspection.
              </p>
            </div>

            <div className="pt-3 border-t border-[#E2DDD3] flex items-start gap-2.5 text-xs">
              <MapPin className="w-4 h-4 text-[#9E2F10] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-[#14181F]">{report.streetAddress}</p>
                <p className="font-mono text-[#667080] mt-0.5 tabular-nums">
                  {report.coordinatesLabel}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2 & 3: AI Findings, Citizen Review & Recommended Next Steps */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 2: AI Findings & Citizen Review */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                  02
                </span>
                <h2 className="font-display font-semibold text-sm sm:text-base text-[#14181F]">
                  AI Findings &amp; Citizen Review
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080]">
                Automated Triage · Review Below
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-[#667080]">Detected Hazard Category</p>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#14181F]">
                    {getCategoryLabel(report.category)}
                  </h3>
                  <p className="text-sm font-medium text-[#464E5B]">{report.title}</p>
                </div>
                <SeverityBadge severity={report.severity} size="md" />
              </div>

              <p className="text-sm sm:text-base text-[#464E5B] leading-relaxed">
                {report.analysis.summary}
              </p>

              <div className={`p-3.5 rounded-xl border text-xs sm:text-sm ${sevStyle.badgeClass}`}>
                <p className="font-semibold">Estimated Response Urgency</p>
                <p className="mt-0.5">{sevStyle.guidance}</p>
              </div>

              {/* Citizen Override Controls */}
              <div className="pt-4 border-t border-[#E2DDD3] space-y-3">
                <p className="text-xs text-[#667080]">
                  Spot a misclassification? Adjust the category or severity below to update your
                  complaint letter and map pin immediately.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="override-category"
                      className="block text-xs font-semibold text-[#14181F]"
                    >
                      Confirm or Adjust Category
                    </label>
                    <select
                      id="override-category"
                      value={report.category}
                      onChange={(e) => handleOverrideCategory(e.target.value as HazardCategory)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                    >
                      {HAZARD_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="override-severity"
                      className="block text-xs font-semibold text-[#14181F]"
                    >
                      Confirm or Adjust Severity
                    </label>
                    <select
                      id="override-severity"
                      value={report.severity}
                      onChange={(e) => handleOverrideSeverity(e.target.value as SeverityLevel)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                    >
                      {SEVERITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Site Observations & Public Safety Risks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-semibold text-sm text-[#14181F] flex items-center gap-2 border-b border-[#EFECE4] pb-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#464E5B] shrink-0" aria-hidden="true" />
                <span>Site Observations</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#464E5B] leading-relaxed">
                {report.analysis.physicalObservations.map((obs, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#667080] font-bold shrink-0" aria-hidden="true">
                      •
                    </span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-semibold text-sm text-[#14181F] flex items-center gap-2 border-b border-[#EFECE4] pb-2.5">
                <ShieldAlert className="w-4 h-4 text-[#991B1B] shrink-0" aria-hidden="true" />
                <span>Public Safety Risks</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#464E5B] leading-relaxed">
                {report.analysis.publicSafetyRisks.map((risk, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#991B1B] font-bold shrink-0" aria-hidden="true">
                      •
                    </span>
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Section 3: Recommended Next Steps & Municipal Dispatch */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                  03
                </span>
                <h2 className="font-display font-semibold text-sm sm:text-base text-[#14181F]">
                  Recommended Next Steps &amp; Dispatch
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080]">
                Ward Routing
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-[#464E5B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-[#667080]">Assigned Department</p>
                    <p className="font-semibold text-[#14181F] mt-0.5">
                      {report.analysis.recommendedDepartment}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#464E5B] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-[#667080]">Recommended Action Window</p>
                    <p className="font-semibold text-[#14181F] mt-0.5">
                      {report.analysis.recommendedActionWindow}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('letter')}
                  className="flex-1 min-h-[48px] px-6 py-3 bg-[#D9481E] hover:bg-[#B83914] text-white font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
                >
                  <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Preview Complaint Letter</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="min-h-[48px] px-5 py-3 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] font-semibold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#464E5B] shrink-0" aria-hidden="true" />
                  <span>View Public Map</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Section 4: On-Demand Real-World Civic Context (Google Maps & Search Grounding) */}
      <div className="space-y-4 pt-2">
        <div className="border-b border-[#E2DDD3] pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#667080]">
              On-Demand Local Lookups
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#14181F] mt-0.5">
              Nearby Ward Offices &amp; Official Helplines
            </h2>
          </div>
          <p className="text-xs text-[#667080]">
            Run either lookup on demand to fetch local civic offices and verified city helplines.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Google Maps Grounding Panel */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-sm sm:text-base text-[#14181F] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#D9481E] shrink-0" aria-hidden="true" />
                  <span>Nearby Ward Offices &amp; Affected Facilities</span>
                </h3>
                <p className="text-xs text-[#667080] mt-0.5">
                  Around {report.streetAddress}, {report.city}
                </p>
              </div>
              {mapsData && (
                <button
                  type="button"
                  onClick={() => void fetchMapsGrounding()}
                  disabled={mapsLoading}
                  className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#14181F] bg-[#EFECE4] hover:bg-[#E2DDD3] border border-[#E2DDD3] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${mapsLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {!mapsData && !mapsLoading && !mapsError && (
                <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#464E5B] leading-relaxed">
                    Find the nearest ward office, utility sub-station, school, or hospital near
                    these coordinates.
                  </p>
                  <button
                    type="button"
                    onClick={() => void fetchMapsGrounding()}
                    className="min-h-[40px] px-4 py-2 bg-[#14181F] hover:bg-[#2A313D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Find Nearby Facilities</span>
                  </button>
                </div>
              )}

              {mapsLoading && (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#464E5B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#D9481E]" aria-hidden="true" />
                  <span>Locating nearby municipal &amp; utility centers on Google Maps...</span>
                </div>
              )}

              {!mapsLoading && mapsError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FEF7DF] border border-[#E5C97B] text-xs text-[#7C4D07]"
                >
                  {mapsError}
                </div>
              )}

              {!mapsLoading && mapsData && (
                <div className="space-y-4">
                  {mapsData.isFallback && mapsData.notice && (
                    <div className="p-3 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] text-xs text-[#464E5B] flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 text-[#667080] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{mapsData.notice}</span>
                    </div>
                  )}

                  {renderSafeGroundingLines(mapsData.summaryMarkdown)}

                  {mapsData.places.length > 0 && (
                    <div className="pt-3 border-t border-[#E2DDD3] space-y-2.5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] font-semibold text-[#667080]">
                        Google Maps Locations
                      </p>
                      <div className="space-y-2">
                        {mapsData.places.map((place, idx) => (
                          <div
                            key={`${place.uri}-${idx}`}
                            className="p-3 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] space-y-1.5"
                          >
                            <a
                              href={place.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs sm:text-sm font-semibold text-[#9E2F10] hover:text-[#D9481E] underline inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span>{place.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </a>
                            {place.reviewSnippets.length > 0 && (
                              <p className="text-[11px] text-[#464E5B] italic">
                                &ldquo;{place.reviewSnippets[0]}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Google Search Grounding Panel */}
          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-sm sm:text-base text-[#14181F] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#464E5B] shrink-0" aria-hidden="true" />
                  <span>Official Portals &amp; Helplines</span>
                </h3>
                <p className="text-xs text-[#667080] mt-0.5">
                  Portals &amp; helplines for {report.city} ({report.ward})
                </p>
              </div>
              {searchData && (
                <button
                  type="button"
                  onClick={() => void fetchSearchGrounding()}
                  disabled={searchLoading}
                  className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#14181F] bg-[#EFECE4] hover:bg-[#E2DDD3] border border-[#E2DDD3] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${searchLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {!searchData && !searchLoading && !searchError && (
                <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#464E5B] leading-relaxed">
                    Look up municipal grievance portals, emergency numbers, and ward advisories.
                  </p>
                  <button
                    type="button"
                    onClick={() => void fetchSearchGrounding()}
                    className="min-h-[40px] px-4 py-2 bg-[#14181F] hover:bg-[#2A313D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Look Up Helplines</span>
                  </button>
                </div>
              )}

              {searchLoading && (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#464E5B]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#464E5B]" aria-hidden="true" />
                  <span>Searching official municipal grievance helplines...</span>
                </div>
              )}

              {!searchLoading && searchError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FEF7DF] border border-[#E5C97B] text-xs text-[#7C4D07]"
                >
                  {searchError}
                </div>
              )}

              {!searchLoading && searchData && (
                <div className="space-y-4">
                  {searchData.isFallback && searchData.notice && (
                    <div className="p-3 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] text-xs text-[#464E5B] flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 text-[#667080] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{searchData.notice}</span>
                    </div>
                  )}

                  {renderSafeGroundingLines(searchData.summaryMarkdown)}

                  {searchData.sources.length > 0 && (
                    <div className="pt-3 border-t border-[#E2DDD3] space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] font-semibold text-[#667080]">
                        Official Web Sources
                      </p>
                      <ul className="space-y-1.5">
                        {searchData.sources.map((src, idx) => (
                          <li key={`${src.uri}-${idx}`}>
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[#9E2F10] hover:text-[#D9481E] underline inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span className="truncate max-w-[260px] sm:max-w-[400px]">
                                {src.title}
                              </span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

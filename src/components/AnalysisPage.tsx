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
    <div className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
      {lines.map((line, idx) => {
        const isBullet = /^[-*•]\s+/.test(line);
        const cleanText = isBullet ? line.replace(/^[-*•]\s+/, '') : line;
        return isBullet ? (
          <p key={idx} className="flex items-start gap-2">
            <span className="text-orange-600 font-bold shrink-0" aria-hidden="true">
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-orange-700">Step 2 of 3 · Gemini Vision AI Assessment</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            AI Hazard Analysis Results
          </h1>
          <p className="text-sm text-slate-600">
            Report ID <span className="font-mono text-slate-800">{report.id}</span> ·{' '}
            {report.ward} · {report.city}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="min-h-[42px] px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Edit Photo / Location</span>
        </button>
      </div>

      {noHazardDetected && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">No clear street hazard detected in this image</p>
            <p className="text-xs sm:text-sm text-amber-800">
              Gemini Vision inspected the photograph and did not confirm a civic hazard. You can
              retake or upload a clearer photo, or manually adjust the category below if needed.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Submitted Evidence Preview */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Submitted Evidence</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              AI Confidence: {report.analysis.confidencePercent}%
            </span>
          </div>

          <div className="relative aspect-[4/3] bg-slate-100">
            <HazardPhoto
              src={report.imageUrl}
              alt={report.title}
              title={report.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-4 space-y-2 text-xs text-slate-600 bg-slate-50 border-t border-slate-200">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-medium text-slate-900">{report.streetAddress}</p>
                <p className="font-mono text-slate-500 mt-0.5">{report.coordinatesLabel}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Structured AI Diagnosis & Overrides */}
        <section className="lg:col-span-7 space-y-5">
          {/* Severity Highlight Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Detected Hazard Type</p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {getCategoryLabel(report.category)}
                </h2>
                <p className="text-sm font-medium text-slate-600">{report.title}</p>
              </div>
              <SeverityBadge severity={report.severity} size="md" />
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {report.analysis.summary}
            </p>

            <div className={`p-3.5 rounded-xl border text-xs sm:text-sm ${sevStyle.badgeClass}`}>
              <p className="font-semibold">Response Urgency</p>
              <p className="mt-0.5">{sevStyle.guidance}</p>
            </div>

            {/* Citizen Override Controls */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="override-category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Confirm or Adjust Category
                </label>
                <select
                  id="override-category"
                  value={report.category}
                  onChange={(e) => handleOverrideCategory(e.target.value as HazardCategory)}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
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
                  className="block text-xs font-semibold text-slate-700"
                >
                  Confirm or Adjust Severity
                </label>
                <select
                  id="override-severity"
                  value={report.severity}
                  onChange={(e) => handleOverrideSeverity(e.target.value as SeverityLevel)}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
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

          {/* Physical Observations & Safety Risks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-slate-700" aria-hidden="true" />
                <span>Site Observations</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
                {report.analysis.physicalObservations.map((obs, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-slate-400 font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" aria-hidden="true" />
                <span>Public Safety Risks</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
                {report.analysis.publicSafetyRisks.map((risk, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-red-500 font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Department & Next Action */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-slate-500 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Responsible Authority</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {report.analysis.recommendedDepartment}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Recommended Action Window</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {report.analysis.recommendedActionWindow}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => onNavigate('letter')}
                className="flex-1 min-h-[48px] px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FileText className="w-5 h-5" aria-hidden="true" />
                <span>Preview Complaint Letter</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="min-h-[48px] px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>View Public Map</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Grounded Real-World Civic Context: On-Demand Google Maps Grounding + Google Search Grounding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Google Maps Grounding Panel */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
                <span>Nearby Ward Offices &amp; Affected Facilities</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Grounded with Google Maps around {report.streetAddress}, {report.city}
              </p>
            </div>
            {mapsData && (
              <button
                type="button"
                onClick={() => void fetchMapsGrounding()}
                disabled={mapsLoading}
                className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${mapsLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            )}
          </div>

          {!mapsData && !mapsLoading && !mapsError && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Find the nearest ward office, utility sub-station, school, or hospital near these coordinates.
              </p>
              <button
                type="button"
                onClick={() => void fetchMapsGrounding()}
                className="min-h-[38px] px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Find Nearby Facilities</span>
              </button>
            </div>
          )}

          {mapsLoading && (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-orange-600" aria-hidden="true" />
              <span>Locating nearby municipal &amp; utility centers on Google Maps...</span>
            </div>
          )}

          {!mapsLoading && mapsError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {mapsError}
            </div>
          )}

          {!mapsLoading && mapsData && (
            <div className="space-y-4">
              {mapsData.isFallback && mapsData.notice && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>{mapsData.notice}</span>
                </div>
              )}

              {renderSafeGroundingLines(mapsData.summaryMarkdown)}

              {mapsData.places.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Google Maps Locations
                  </p>
                  <div className="space-y-2">
                    {mapsData.places.map((place, idx) => (
                      <div
                        key={`${place.uri}-${idx}`}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                      >
                        <a
                          href={place.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs sm:text-sm font-semibold text-orange-700 hover:text-orange-800 underline inline-flex items-center gap-1.5"
                        >
                          <span>{place.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        {place.reviewSnippets.length > 0 && (
                          <p className="text-[11px] text-slate-600 italic">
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
        </section>

        {/* Google Search Grounding Panel */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span>Official Municipal Portals &amp; Helplines</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verified portals &amp; helplines for {report.city} ({report.ward})
              </p>
            </div>
            {searchData && (
              <button
                type="button"
                onClick={() => void fetchSearchGrounding()}
                disabled={searchLoading}
                className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${searchLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            )}
          </div>

          {!searchData && !searchLoading && !searchError && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Look up current municipal grievance portals, emergency numbers, and ward advisories.
              </p>
              <button
                type="button"
                onClick={() => void fetchSearchGrounding()}
                className="min-h-[38px] px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Look Up Helplines</span>
              </button>
            </div>
          )}

          {searchLoading && (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-slate-700" aria-hidden="true" />
              <span>Searching official municipal grievance helplines...</span>
            </div>
          )}

          {!searchLoading && searchError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {searchError}
            </div>
          )}

          {!searchLoading && searchData && (
            <div className="space-y-4">
              {searchData.isFallback && searchData.notice && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  <span>{searchData.notice}</span>
                </div>
              )}

              {renderSafeGroundingLines(searchData.summaryMarkdown)}

              {searchData.sources.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Official Web Sources</p>
                  <ul className="space-y-1.5">
                    {searchData.sources.map((src, idx) => (
                      <li key={`${src.uri}-${idx}`}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-orange-700 hover:text-orange-800 underline inline-flex items-center gap-1.5"
                        >
                          <span className="truncate max-w-[320px] sm:max-w-[420px]">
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
        </section>
      </div>
    </div>
  );
}

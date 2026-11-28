import { useEffect, useMemo, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { FileText, MapPin, Plus, ShieldAlert } from 'lucide-react';
import {
  CITY_MUNICIPAL_CORPS,
  HAZARD_CATEGORIES,
  INDIAN_CITIES,
  SEVERITY_STYLES,
  getCategoryLabel,
} from '../data/sampleHazards';
import type {
  HazardCategory,
  HazardReport,
  HazardStatus,
  IndianCity,
  PageId,
  SeverityLevel,
} from '../types/hazard';
import { HazardPhoto } from './HazardPhoto';
import { SeverityBadge } from './SeverityBadge';

interface HazardMapPageProps {
  hazards: HazardReport[];
  selectedHazardId: string | null;
  currentUserUid?: string | null;
  onSelectHazard: (id: string) => void;
  onInspectHazard: (report: HazardReport, targetPage: 'analysis' | 'letter') => void;
  onUpdateHazardStatus?: (hazardId: string, status: HazardStatus) => Promise<void> | void;
  onNavigate: (page: PageId) => void;
}

type SeverityGroupFilter = 'all' | 'high-risk' | 'lower-risk';

const INDIA_OVERVIEW_CENTER = { lat: 21.1458, lng: 79.0882 };
const INDIA_OVERVIEW_ZOOM = 5;
const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

const STATUS_OPTIONS: HazardStatus[] = [
  'Reported',
  'Under Inspection',
  'Repair Scheduled',
  'Resolved',
];

function getPinPalette(severity: SeverityLevel) {
  const isHighRisk = severity === 'critical' || severity === 'high';
  return isHighRisk
    ? {
        background: '#DC2626',
        borderColor: '#7F1D1D',
        glyphColor: '#FFFFFF',
        glyphText: '!',
      }
    : {
        background: '#EAB308',
        borderColor: '#854D0E',
        glyphColor: '#1E293B',
        glyphText: '•',
      };
}

function MapCameraController({
  center,
  zoom,
}: {
  center: { lat: number; lng: number };
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(zoom);
  }, [map, center, zoom]);

  return null;
}

function HazardAdvancedMarker({
  report,
  isSelected,
  isInfoOpen,
  onSelect,
  onCloseInfo,
  onInspect,
}: {
  report: HazardReport;
  isSelected: boolean;
  isInfoOpen: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
  onInspect: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const palette = getPinPalette(report.severity);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: report.lat, lng: report.lng }}
        onClick={onSelect}
        title={`${report.title} (${SEVERITY_STYLES[report.severity].label})`}
        zIndex={isSelected ? 50 : 10}
      >
        <Pin
          background={palette.background}
          borderColor={palette.borderColor}
          glyphColor={palette.glyphColor}
          glyphText={palette.glyphText}
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onCloseInfo}>
          <div className="space-y-1.5 text-slate-900 pr-1">
            <p className="text-[11px] font-mono text-slate-500 m-0">
              {report.id} · {report.city}
            </p>
            <p className="font-semibold text-sm text-slate-900 m-0 leading-snug">
              {report.title}
            </p>
            <p className="text-xs text-slate-600 m-0">{report.streetAddress}</p>
            <div className="pt-1 flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold ${
                  report.severity === 'critical' || report.severity === 'high'
                    ? 'text-red-700'
                    : 'text-amber-700'
                }`}
              >
                {SEVERITY_STYLES[report.severity].label} Severity
              </span>
              <button
                type="button"
                onClick={onInspect}
                className="text-xs font-semibold text-orange-700 underline"
              >
                Details
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapCanvasContent({
  filteredHazards,
  activeReport,
  openInfoId,
  mapViewport,
  onSelectMarker,
  onCloseInfo,
  onInspectHazard,
}: {
  filteredHazards: HazardReport[];
  activeReport: HazardReport | null;
  openInfoId: string | null;
  mapViewport: { center: { lat: number; lng: number }; zoom: number };
  onSelectMarker: (id: string) => void;
  onCloseInfo: () => void;
  onInspectHazard: (report: HazardReport, targetPage: 'analysis' | 'letter') => void;
}) {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 text-slate-700 space-y-2">
        <MapPin className="w-6 h-6 text-slate-500" aria-hidden="true" />
        <p className="text-sm font-semibold text-slate-900">
          Google Maps could not be loaded right now
        </p>
        <p className="text-xs text-slate-600 max-w-sm">
          You can still browse pinned hazard reports and inspect AI assessments from the panel on the right.
        </p>
      </div>
    );
  }

  return (
    <Map
      mapId="DEMO_MAP_ID"
      defaultCenter={INDIA_OVERVIEW_CENTER}
      defaultZoom={INDIA_OVERVIEW_ZOOM}
      gestureHandling="greedy"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      <MapCameraController center={mapViewport.center} zoom={mapViewport.zoom} />

      {filteredHazards.map((report) => (
        <HazardAdvancedMarker
          key={report.id}
          report={report}
          isSelected={activeReport?.id === report.id}
          isInfoOpen={openInfoId === report.id}
          onSelect={() => onSelectMarker(report.id)}
          onCloseInfo={onCloseInfo}
          onInspect={() => onInspectHazard(report, 'analysis')}
        />
      ))}
    </Map>
  );
}

export function HazardMapPage({
  hazards,
  selectedHazardId,
  currentUserUid,
  onSelectHazard,
  onInspectHazard,
  onUpdateHazardStatus,
  onNavigate,
}: HazardMapPageProps) {
  const [cityFilter, setCityFilter] = useState<IndianCity | 'All'>('All');
  const [severityFilter, setSeverityFilter] = useState<SeverityGroupFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<HazardCategory | 'all'>('all');
  const [openInfoId, setOpenInfoId] = useState<string | null>(selectedHazardId);

  const filteredHazards = useMemo(() => {
    return hazards.filter((item) => {
      if (cityFilter !== 'All' && item.city !== cityFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (severityFilter === 'high-risk') {
        return item.severity === 'critical' || item.severity === 'high';
      }
      if (severityFilter === 'lower-risk') {
        return item.severity === 'medium' || item.severity === 'low';
      }
      return true;
    });
  }, [hazards, cityFilter, severityFilter, categoryFilter]);

  const activeReport = useMemo(() => {
    return (
      filteredHazards.find((h) => h.id === selectedHazardId) ??
      filteredHazards[0] ??
      null
    );
  }, [filteredHazards, selectedHazardId]);

  const mapViewport = useMemo<{ center: { lat: number; lng: number }; zoom: number }>(() => {
    if (selectedHazardId) {
      const selected = filteredHazards.find((h) => h.id === selectedHazardId);
      if (selected) {
        return { center: { lat: selected.lat, lng: selected.lng }, zoom: 14 };
      }
    }
    if (cityFilter !== 'All') {
      const cityInfo = CITY_MUNICIPAL_CORPS[cityFilter];
      return { center: { lat: cityInfo.lat, lng: cityInfo.lng }, zoom: cityInfo.zoom };
    }
    return { center: INDIA_OVERVIEW_CENTER, zoom: INDIA_OVERVIEW_ZOOM };
  }, [cityFilter, selectedHazardId, filteredHazards]);

  const highRiskCount = filteredHazards.filter(
    (h) => h.severity === 'critical' || h.severity === 'high'
  ).length;
  const lowerRiskCount = filteredHazards.length - highRiskCount;

  const handleSelectMarker = (id: string) => {
    onSelectHazard(id);
    setOpenInfoId(id);
  };

  const isOwnerOfActive =
    Boolean(activeReport && currentUserUid && activeReport.reporterUid === currentUserUid);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Public Hazard Map
          </h1>
          <p className="text-sm text-slate-600">
            Interactive Google Map of reported hazards across Indian cities. Tap any pin to inspect
            severity and municipal routing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="min-h-[42px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add New Hazard Pin</span>
        </button>
      </div>

      {/* Filters & Color Legend Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        {/* City Quick-Jump Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCityFilter('All')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              cityFilter === 'All'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All India ({hazards.length})
          </button>
          {INDIAN_CITIES.map((city) => {
            const count = hazards.filter((h) => h.city === city).length;
            const active = cityFilter === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {city} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {/* Severity & Category Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSeverityFilter('all')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  severityFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Severities
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('high-risk')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  severityFilter === 'high-risk'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                High-Severity ({highRiskCount})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('lower-risk')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  severityFilter === 'lower-risk'
                    ? 'bg-white text-amber-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lower-Severity ({lowerRiskCount})
              </button>
            </div>

            <select
              aria-label="Filter by hazard category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as HazardCategory | 'all')}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600"
            >
              <option value="all">All Hazard Types</option>
              {HAZARD_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Explicit Map Pin Color Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full bg-red-600 border border-red-900 inline-flex items-center justify-center text-[9px] font-bold text-white"
                aria-hidden="true"
              >
                !
              </span>
              <span>Red: High-Severity (Exposed Wires, Open Manholes)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-amber-700 inline-flex items-center justify-center text-[9px] font-bold text-slate-900"
                aria-hidden="true"
              >
                •
              </span>
              <span>Yellow: Lower-Severity (Potholes, Streetlights)</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main Map + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Google Maps Platform Interactive Map */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden isolate relative z-0">
          <div className="h-[420px] sm:h-[500px] lg:h-[560px] w-full bg-slate-100">
            {GOOGLE_MAPS_API_KEY ? (
              <APIProvider
                apiKey={GOOGLE_MAPS_API_KEY}
                libraries={['marker']}
                language="en"
                region="IN"
              >
                <MapCanvasContent
                  filteredHazards={filteredHazards}
                  activeReport={activeReport}
                  openInfoId={openInfoId}
                  mapViewport={mapViewport}
                  onSelectMarker={handleSelectMarker}
                  onCloseInfo={() => setOpenInfoId(null)}
                  onInspectHazard={onInspectHazard}
                />
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 text-slate-700 space-y-2">
                <MapPin className="w-6 h-6 text-slate-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-900">
                  Google Maps API key unavailable
                </p>
                <p className="text-xs text-slate-600 max-w-sm">
                  Use the report list on the right to review hazard coordinates, AI assessments, and complaint letters.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Right Detail Panel */}
        <aside className="lg:col-span-4 space-y-4">
          {activeReport ? (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="aspect-[16/10] bg-slate-100">
                <HazardPhoto
                  src={activeReport.imageUrl}
                  alt={activeReport.title}
                  title={activeReport.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={activeReport.severity} />
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {activeReport.id}
                  </span>
                </div>

                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 leading-snug">
                    {activeReport.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {getCategoryLabel(activeReport.category)} · {activeReport.ward} ·{' '}
                    {activeReport.city}
                  </p>
                </div>

                <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                  <p className="font-medium text-slate-800">{activeReport.streetAddress}</p>
                  <p className="font-mono text-slate-500">{activeReport.coordinatesLabel}</p>
                  <p>{activeReport.analysis.summary}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div>
                    <p className="text-slate-500">Assigned Department</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {activeReport.analysis.recommendedDepartment}
                    </p>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Status</span>
                    {isOwnerOfActive && onUpdateHazardStatus && activeReport.status !== 'Resolved' ? (
                      <select
                        aria-label="Update hazard repair status"
                        value={activeReport.status}
                        onChange={(e) =>
                          void onUpdateHazardStatus(
                            activeReport.id,
                            e.target.value as HazardStatus
                          )
                        }
                        className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-semibold text-slate-800">{activeReport.status}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onInspectHazard(activeReport, 'analysis')}
                    className="min-h-[42px] px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>AI Analysis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectHazard(activeReport, 'letter')}
                    className="min-h-[42px] px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Complaint Letter</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
              <MapPin className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">No hazards match this filter</p>
              <p className="text-xs text-slate-500">
                Try selecting &ldquo;All India&rdquo; or resetting the severity filter.
              </p>
            </div>
          )}

          {/* Scrollable Quick Pin List */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900">
                Pinned Reports ({filteredHazards.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100 max-h-[260px] overflow-y-auto">
              {filteredHazards.map((item) => {
                const isSelected = activeReport?.id === item.id;
                const isRed = item.severity === 'critical' || item.severity === 'high';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMarker(item.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors min-h-[56px] ${
                      isSelected ? 'bg-orange-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.city} · {item.ward}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                        isRed
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {SEVERITY_STYLES[item.severity].label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { Component, useEffect, useMemo, useState, type ReactNode } from 'react';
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
  HAZARD_CATEGORIES,
  SEVERITY_STYLES,
  getCategoryLabel,
  getCityInfo,
} from '../data/sampleHazards';
import type {
  HazardCategory,
  HazardReport,
  HazardStatus,
  IndianCity,
  PageId,
  SeverityLevel,
} from '../types/hazard';
import { CityCombobox, type CitySelection } from './CityCombobox';
import { HazardPhoto } from './HazardPhoto';
import { SeverityBadge } from './SeverityBadge';

interface HazardMapPageProps {
  hazards: HazardReport[];
  selectedHazardId: string | null;
  currentUserUid?: string | null;
  onSelectHazard: (id: string) => void;
  onInspectHazard: (report: HazardReport, targetPage: 'analysis' | 'letter') => void;
  onUpdateHazardStatus?: (hazardId: string, status: HazardStatus) => Promise<void> | void;
  onReportInCity?: (city: string, lat?: number, lng?: number) => void;
  onNavigate: (page: PageId) => void;
}

type SeverityGroupFilter = 'all' | 'high-risk' | 'lower-risk';

const INDIA_OVERVIEW_CENTER = { lat: 21.1458, lng: 79.0882 };
const INDIA_OVERVIEW_ZOOM = 5;
const RAW_GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)
    ?.trim()
    .replace(/^['"]|['"]$/g, '') ?? '';
const GOOGLE_MAPS_API_KEY =
  RAW_GOOGLE_MAPS_API_KEY && RAW_GOOGLE_MAPS_API_KEY !== 'MY_GOOGLE_MAPS_API_KEY'
    ? RAW_GOOGLE_MAPS_API_KEY
    : '';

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
          <div className="space-y-1.5 text-[#14181F] pr-1">
            <p className="text-[11px] font-mono text-[#667080] m-0">
              {report.id} · {report.city}
            </p>
            <p className="font-semibold text-sm text-[#14181F] m-0 leading-snug">
              {report.title}
            </p>
            <p className="text-xs text-[#464E5B] m-0">{report.streetAddress}</p>
            <div className="pt-1 flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold ${
                  report.severity === 'critical' || report.severity === 'high'
                    ? 'text-[#991B1B]'
                    : 'text-[#8F5908]'
                }`}
              >
                {SEVERITY_STYLES[report.severity].label} Severity
              </span>
              <button
                type="button"
                onClick={onInspect}
                className="text-xs font-semibold text-[#9E2F10] hover:text-[#D9481E] underline"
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

class MapErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('Google Maps container recovered from error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function MapFallbackCard({
  title = 'Google Maps could not be loaded right now',
  subtitle = 'Check your VITE_GOOGLE_MAPS_API_KEY in Settings > Secrets, or browse pinned hazard reports and AI assessments on the right.',
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EFECE4] text-[#464E5B] space-y-2">
      <MapPin className="w-6 h-6 text-[#667080]" aria-hidden="true" />
      <p className="text-sm font-semibold text-[#14181F]">{title}</p>
      <p className="text-xs text-[#464E5B] max-w-sm">{subtitle}</p>
    </div>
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
  const [hasAuthFailure, setHasAuthFailure] = useState(false);

  useEffect(() => {
    const onAuthFailure = () => setHasAuthFailure(true);
    window.addEventListener('gmp-quota-exceeded', onAuthFailure);
    return () => window.removeEventListener('gmp-quota-exceeded', onAuthFailure);
  }, []);

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      setHasAuthFailure(true);
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (
    hasAuthFailure ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return <MapFallbackCard />;
  }

  if (status !== APILoadingStatus.LOADED) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EFECE4] text-[#464E5B] space-y-2">
        <MapPin className="w-6 h-6 text-[#667080] animate-pulse" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#14181F]">Loading Google Maps...</p>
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
  onReportInCity,
  onNavigate,
}: HazardMapPageProps) {
  const [cityFilter, setCityFilter] = useState<IndianCity | 'All'>('All');
  const [selectedCityCoords, setSelectedCityCoords] = useState<{
    name: string;
    lat?: number;
    lng?: number;
  } | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityGroupFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<HazardCategory | 'all'>('all');
  const [openInfoId, setOpenInfoId] = useState<string | null>(selectedHazardId);

  const activeCities = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of hazards) {
      counts[h.city] = (counts[h.city] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([city]) => city);
  }, [hazards]);

  const filteredHazards = useMemo(() => {
    return hazards.filter((item) => {
      if (
        cityFilter !== 'All' &&
        item.city.trim().toLowerCase() !== cityFilter.trim().toLowerCase()
      ) {
        return false;
      }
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
      const firstInCity = filteredHazards[0];
      const fallbackLat =
        firstInCity?.lat ??
        (selectedCityCoords?.name.toLowerCase() === cityFilter.toLowerCase()
          ? selectedCityCoords.lat
          : undefined);
      const fallbackLng =
        firstInCity?.lng ??
        (selectedCityCoords?.name.toLowerCase() === cityFilter.toLowerCase()
          ? selectedCityCoords.lng
          : undefined);
      const cityInfo = getCityInfo(cityFilter, fallbackLat, fallbackLng);
      return { center: { lat: cityInfo.lat, lng: cityInfo.lng }, zoom: cityInfo.zoom };
    }
    return { center: INDIA_OVERVIEW_CENTER, zoom: INDIA_OVERVIEW_ZOOM };
  }, [cityFilter, selectedHazardId, filteredHazards, selectedCityCoords]);

  const handleSelectCityFilter = (selection: CitySelection) => {
    if (selection.source === 'all' || selection.name === 'All') {
      setCityFilter('All');
      setSelectedCityCoords(null);
      return;
    }
    setCityFilter(selection.name);
    setSelectedCityCoords({
      name: selection.name,
      lat: selection.lat,
      lng: selection.lng,
    });
  };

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
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9E2F10]">
            Public Ward Ledger · Live Map
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[#14181F]">
            Public Hazard Map
          </h1>
          <p className="text-sm sm:text-base text-[#464E5B] max-w-2xl">
            Interactive Google Map of reported hazards across Indian cities. Select any pin to
            inspect severity, coordinates, and municipal routing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="min-h-[44px] px-4 py-2.5 bg-[#D9481E] hover:bg-[#B83914] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add New Hazard Pin</span>
        </button>
      </div>

      {/* Filters & Color Legend Bar */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl relative z-20">
        {/* Active Pin Cities Quick-Jump Strip */}
        <div className="px-4 py-3 bg-[#FCFBF8] border-b border-[#E2DDD3] rounded-t-2xl flex items-center gap-2 overflow-x-auto">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#667080] shrink-0 mr-1">
            Active Pins:
          </span>
          <button
            type="button"
            onClick={() => {
              setCityFilter('All');
              setSelectedCityCoords(null);
            }}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              cityFilter === 'All'
                ? 'bg-[#14181F] text-white'
                : 'bg-[#EFECE4] text-[#464E5B] hover:bg-[#E2DDD3] hover:text-[#14181F]'
            }`}
          >
            All India ({hazards.length})
          </button>
          {activeCities.map((city) => {
            const count = hazards.filter((h) => h.city === city).length;
            const active = cityFilter === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityFilter(city);
                  setSelectedCityCoords(null);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#D9481E] text-white'
                    : 'bg-[#EFECE4] text-[#464E5B] hover:bg-[#E2DDD3] hover:text-[#14181F]'
                }`}
              >
                {city} ({count})
              </button>
            );
          })}
        </div>

        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* City, Severity & Category Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-64">
              <CityCombobox
                id="map-city-search"
                ariaLabel="Search and jump to any Indian city or town"
                value={cityFilter}
                onSelect={handleSelectCityFilter}
                allowAllOption
                allOptionLabel="All Cities (India)"
                allowCustomEntry
                compact
                extraCities={activeCities}
                placeholder="Jump to any Indian city or town..."
              />
            </div>

            <div className="inline-flex items-center p-1 bg-[#EFECE4] border border-[#E2DDD3] rounded-xl">
              <button
                type="button"
                onClick={() => setSeverityFilter('all')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  severityFilter === 'all'
                    ? 'bg-[#FFFFFF] text-[#14181F] border border-[#E2DDD3]'
                    : 'text-[#464E5B] hover:text-[#14181F]'
                }`}
              >
                All Severities
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('high-risk')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                  severityFilter === 'high-risk'
                    ? 'bg-[#FFFFFF] text-[#991B1B] border border-[#E5A4A4]'
                    : 'text-[#464E5B] hover:text-[#14181F]'
                }`}
              >
                High-Severity ({highRiskCount})
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('lower-risk')}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                  severityFilter === 'lower-risk'
                    ? 'bg-[#FFFFFF] text-[#8F5908] border border-[#E5C97B]'
                    : 'text-[#464E5B] hover:text-[#14181F]'
                }`}
              >
                Lower-Severity ({lowerRiskCount})
              </button>
            </div>

            <select
              aria-label="Filter by hazard category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as HazardCategory | 'all')}
              className="min-h-[42px] px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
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
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#464E5B]">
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
        <section className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden isolate relative z-0">
          <div className="h-[420px] sm:h-[500px] lg:h-[560px] w-full bg-[#EFECE4]">
            {GOOGLE_MAPS_API_KEY ? (
              <MapErrorBoundary fallback={<MapFallbackCard />}>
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
              </MapErrorBoundary>
            ) : (
              <MapFallbackCard
                title="Google Maps API key unavailable"
                subtitle="Use the report list on the right to review hazard coordinates, AI assessments, and complaint letters."
              />
            )}
          </div>
        </section>

        {/* Right Detail & Pinned Ledger Panel */}
        <aside className="lg:col-span-4 space-y-4">
          {activeReport ? (
            <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
              <div className="aspect-[16/10] bg-[#EFECE4]">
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
                  <span className="font-mono text-xs text-[#667080] tabular-nums">
                    {activeReport.id}
                  </span>
                </div>

                <div>
                  <h2 className="font-display font-bold text-lg text-[#14181F] leading-snug">
                    {activeReport.title}
                  </h2>
                  <p className="text-xs text-[#464E5B] font-medium mt-1">
                    {getCategoryLabel(activeReport.category)} · {activeReport.ward} ·{' '}
                    {activeReport.city}
                  </p>
                </div>

                <div className="text-xs text-[#464E5B] space-y-1.5 pt-3 border-t border-[#EFECE4]">
                  <p className="font-semibold text-[#14181F]">{activeReport.streetAddress}</p>
                  <p className="font-mono text-[#667080] tabular-nums">
                    {activeReport.coordinatesLabel}
                  </p>
                  <p className="leading-relaxed">{activeReport.analysis.summary}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] text-xs space-y-2.5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#667080]">
                      Assigned Department
                    </p>
                    <p className="font-semibold text-[#14181F] mt-0.5">
                      {activeReport.analysis.recommendedDepartment}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#E2DDD3] flex items-center justify-between gap-2">
                    <span className="text-[#667080] font-medium">Status</span>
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
                        className="px-2.5 py-1 text-xs font-semibold bg-[#FFFFFF] border border-[#C9C2B4] rounded-lg text-[#14181F] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-semibold text-[#14181F]">{activeReport.status}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onInspectHazard(activeReport, 'analysis')}
                    className="min-h-[42px] px-3 py-2 bg-[#14181F] hover:bg-[#2A313D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>AI Analysis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectHazard(activeReport, 'letter')}
                    className="min-h-[42px] px-3 py-2 bg-[#D9481E] hover:bg-[#B83914] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Complaint Letter</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl p-6 text-center space-y-3">
              <MapPin className="w-6 h-6 text-[#667080] mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#14181F]">
                  {cityFilter !== 'All'
                    ? `No hazard pins in ${cityFilter} yet`
                    : 'No hazards match this filter'}
                </p>
                <p className="text-xs text-[#464E5B]">
                  {cityFilter !== 'All'
                    ? `The map is centered on ${cityFilter}. Be the first to log a street hazard here or view all Indian pins.`
                    : 'Try selecting "All India" or resetting the severity filter.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {cityFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onReportInCity) {
                        const info = getCityInfo(
                          cityFilter,
                          selectedCityCoords?.lat,
                          selectedCityCoords?.lng
                        );
                        onReportInCity(cityFilter, info.lat, info.lng);
                      } else {
                        onNavigate('report');
                      }
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 bg-[#D9481E] hover:bg-[#B83914] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report in {cityFilter}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCityFilter('All');
                    setSelectedCityCoords(null);
                    setSeverityFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 bg-[#EFECE4] hover:bg-[#E2DDD3] text-[#14181F] text-xs font-semibold rounded-xl transition-colors"
                >
                  Show All India
                </button>
              </div>
            </div>
          )}

          {/* Scrollable Quick Pin Ledger */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2DDD3] bg-[#FCFBF8] flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-[#14181F] tabular-nums">
                Pinned Reports ({filteredHazards.length})
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#667080]">
                Select pin
              </span>
            </div>
            <div className="divide-y divide-[#EFECE4] max-h-[260px] overflow-y-auto">
              {filteredHazards.map((item) => {
                const isSelected = activeReport?.id === item.id;
                const sevStyle = SEVERITY_STYLES[item.severity];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMarker(item.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors min-h-[56px] ${
                      isSelected ? 'bg-[#FDF0EB]' : 'hover:bg-[#FCFBF8]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-[#9E2F10]' : 'text-[#14181F]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#667080] truncate mt-0.5">
                        {item.city} · {item.ward}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${sevStyle.badgeClass}`}
                    >
                      {sevStyle.label}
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

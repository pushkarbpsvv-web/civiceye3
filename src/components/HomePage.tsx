import { ArrowRight, Box, Camera, FileText, MapPin, ShieldAlert } from 'lucide-react';
import {
  CITY_MUNICIPAL_CORPS,
  FEATURED_PHOTO_CATEGORIES,
  SAMPLE_HAZARDS,
  SEVERITY_STYLES,
  getCategoryLabel,
} from '../data/sampleHazards';
import type { HazardCategory, HazardReport, PageId } from '../types/hazard';
import { HazardPhoto } from './HazardPhoto';
import { SeverityBadge } from './SeverityBadge';

interface HomePageProps {
  hazards: HazardReport[];
  onNavigate: (page: PageId) => void;
  onStartReportWithCategory: (category: HazardCategory) => void;
  onInspectHazard: (report: HazardReport, targetPage: 'analysis' | 'letter' | 'map') => void;
}

const SAMPLE_HAZARD_IDS = new Set(SAMPLE_HAZARDS.map((item) => item.id));

const WORKFLOW_STEPS: Array<{
  step: string;
  title: string;
  desc: string;
  actionLabel: string;
  icon: typeof Camera;
  page: PageId;
}> = [
  {
    step: '01.',
    title: 'Capture Field Evidence',
    desc: 'Upload a street photograph or capture one live, then lock GPS coordinates and ward details.',
    actionLabel: 'Open reporter',
    icon: Camera,
    page: 'report',
  },
  {
    step: '02.',
    title: 'Gemini Vision Triage',
    desc: 'Automated inspection classifies the hazard, explains public risks, and assigns severity for your review.',
    actionLabel: 'View sample triage',
    icon: ShieldAlert,
    page: 'analysis',
  },
  {
    step: '03.',
    title: 'Formal Ward Dispatch',
    desc: 'Generate a structured complaint letter addressed to the responsible Indian municipal body or utility.',
    actionLabel: 'Preview letter',
    icon: FileText,
    page: 'letter',
  },
  {
    step: '04.',
    title: 'Public Map Accountability',
    desc: 'Pin verified red high-risk and yellow moderate issues onto the shared city hazard map.',
    actionLabel: 'Explore map',
    icon: MapPin,
    page: 'map',
  },
];

export function HomePage({
  hazards,
  onNavigate,
  onStartReportWithCategory,
  onInspectHazard,
}: HomePageProps) {
  const highSeverityCount = hazards.filter(
    (h) => h.severity === 'critical' || h.severity === 'high'
  ).length;
  const liveReportsCount = hazards.filter((h) => !SAMPLE_HAZARD_IDS.has(h.id)).length;
  const sampleReportsCount = hazards.length - liveReportsCount;
  const citiesCoveredCount = Object.keys(CITY_MUNICIPAL_CORPS).length;

  const featuredHazard = hazards[0];
  const isFeaturedSample = featuredHazard ? SAMPLE_HAZARD_IDS.has(featuredHazard.id) : true;

  return (
    <div className="space-y-12 sm:space-y-14 pb-8">
      {/* Editorial Hero + Unobstructed Featured Dispatch Dossier */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-8 py-1">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-[0.04em] text-[#9E2F10]">
              Urban Infrastructure Intelligence · India
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.03em] text-[#14181F] leading-[1.09] [text-wrap:balance] max-w-[18ch]">
              Document street hazards. Route verified civic action.
            </h1>
            <p className="text-base text-[#464E5B] leading-[1.65] max-w-[58ch]">
              CivicEye turns citizen photographs of potholes, open manholes, exposed electrical
              wires, broken streetlights, and collapsed roads into structured AI safety assessments,
              formal municipal letters, and public city map pins.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="min-h-[46px] px-5 py-2.5 bg-[#D9481E] hover:bg-[#B83914] text-white font-semibold text-sm sm:text-base rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Report Hazard</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="min-h-[46px] px-5 py-2.5 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] font-semibold text-sm sm:text-base rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14181F]"
              >
                <MapPin className="w-4 h-4 shrink-0 text-[#464E5B]" aria-hidden="true" />
                <span>View Public Hazard Map</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#E2DDD3] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#667080]">
              <span className="font-semibold text-[#464E5B]">Municipal bodies supported:</span>
              <span>BBMP Bengaluru</span>
              <span aria-hidden="true">·</span>
              <span>BMC Mumbai</span>
              <span aria-hidden="true">·</span>
              <span>MCD Delhi NCR</span>
              <span aria-hidden="true">·</span>
              <span>GHMC Hyderabad</span>
              <span aria-hidden="true">·</span>
              <span>PMC Pune</span>
              <span aria-hidden="true">·</span>
              <span>GCC Chennai</span>
            </div>
          </div>
        </div>

        {/* Featured Civic Intelligence Report Dossier */}
        <div className="lg:col-span-5">
          {featuredHazard ? (
            <article className="h-full bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#464E5B]">
                  {isFeaturedSample ? 'Featured Sample Dispatch' : 'Latest Citizen Dispatch'}
                </span>
                <span className="font-mono text-[#667080] tabular-nums">{featuredHazard.id}</span>
              </div>

              <div className="aspect-[16/10] w-full bg-[#EFECE4] overflow-hidden border-b border-[#E2DDD3]">
                <HazardPhoto
                  src={featuredHazard.imageUrl}
                  alt={featuredHazard.title}
                  title={featuredHazard.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SeverityBadge severity={featuredHazard.severity} size="sm" />
                    <span className="text-xs text-[#667080] tabular-nums">
                      {featuredHazard.status} · {featuredHazard.reportedAt}
                    </span>
                  </div>

                  <h2 className="font-display font-bold text-lg text-[#14181F] leading-snug">
                    {featuredHazard.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#464E5B] leading-relaxed">
                    {featuredHazard.streetAddress} — {featuredHazard.ward}, {featuredHazard.city}
                  </p>
                </div>

                <dl className="pt-3 border-t border-[#EFECE4] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[#667080]">Assigned Authority</dt>
                    <dd className="font-medium text-[#14181F] mt-0.5 line-clamp-2">
                      {featuredHazard.analysis.recommendedDepartment}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#667080]">GPS Coordinates</dt>
                    <dd className="font-mono text-[#464E5B] mt-0.5 tabular-nums">
                      {featuredHazard.coordinatesLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="px-5 py-3 bg-[#FCFBF8] border-t border-[#E2DDD3] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onInspectHazard(featuredHazard, 'map')}
                  className="text-xs font-medium text-[#464E5B] hover:text-[#14181F] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Locate on map</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectHazard(featuredHazard, 'analysis')}
                  className="text-xs font-semibold text-[#9E2F10] hover:text-[#D9481E] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <span>Inspect AI Triage</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ) : (
            <div className="h-full min-h-[300px] bg-[#FCFBF8] border border-[#E2DDD3] rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3">
              <MapPin className="w-6 h-6 text-[#667080]" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#14181F]">No hazard reports yet</p>
              <p className="text-xs text-[#464E5B] max-w-xs">
                Submit a street photograph to generate the first AI triage report and map pin.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Ruled Operational Ledger Bar */}
      <section
        aria-label="Platform overview"
        className="border-y border-[#E2DDD3] bg-[#FCFBF8] grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD3]"
      >
        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-[#464E5B]">Tracked Hazard Pins</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#14181F] font-display tabular-nums">
            {hazards.length}
          </p>
          <p className="text-xs text-[#667080] tabular-nums">
            {liveReportsCount} live citizen · {sampleReportsCount} sample
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-[#464E5B]">High-Severity Flags</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#991B1B] font-display tabular-nums">
            {highSeverityCount}
          </p>
          <p className="text-xs text-[#667080]">Critical &amp; high-risk reports</p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-[#464E5B]">Cities Covered</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#14181F] font-display tabular-nums">
            {citiesCoveredCount}
          </p>
          <p className="text-xs text-[#667080]">Major Indian civic bodies</p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-[#464E5B]">Escalation Stages</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#14181F] font-display tabular-nums">
            4 Steps
          </p>
          <p className="text-xs text-[#667080]">Photo to ward letter &amp; map</p>
        </div>
      </section>

      {/* Four-Stage Citizen Workflow (Ruled Editorial Grid, no heavy card clutter) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#9E2F10]">How CivicEye Works</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14181F] mt-1">
              From street photograph to municipal dispatch
            </h2>
          </div>
          <p className="text-sm text-[#464E5B]">
            Four structured stages linking citizen evidence with ward accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group text-left border-t-2 border-[#E2DDD3] hover:border-[#D9481E] pt-4 transition-colors flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                      {item.step}
                    </span>
                    <Icon
                      className="w-4 h-4 text-[#667080] group-hover:text-[#D9481E] transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#14181F]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#464E5B] leading-relaxed">{item.desc}</p>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#464E5B] group-hover:text-[#9E2F10] transition-colors">
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Hazard Taxonomy Directory + 3D Structural Cross-Link */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2 border-t border-[#E2DDD3]">
        <div className="lg:col-span-4 space-y-4 lg:pt-2">
          <p className="text-xs font-semibold text-[#9E2F10]">Reportable Categories</p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14181F] [text-wrap:balance]">
            Start with a hazard type or let AI detect it
          </h2>
          <p className="text-sm text-[#464E5B] leading-relaxed">
            Choose one of the five primary urban hazards to pre-select its category, or upload any
            street photo for Gemini Vision auto-classification.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('scene3d')}
              className="min-h-[42px] px-4 py-2 bg-[#FCFBF8] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] text-xs sm:text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors"
            >
              <Box className="w-4 h-4 text-[#464E5B]" aria-hidden="true" />
              <span>Inspect Hazards in 3D</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl divide-y divide-[#EFECE4] overflow-hidden">
          {FEATURED_PHOTO_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onStartReportWithCategory(category.id)}
              className="group w-full text-left p-4 hover:bg-[#FCFBF8] transition-colors flex items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9481E]"
            >
              <div className="w-20 sm:w-24 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFECE4] border border-[#E2DDD3] shrink-0">
                <HazardPhoto
                  src={category.sampleImage}
                  alt={category.label}
                  title={category.label}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display font-semibold text-sm sm:text-base text-[#14181F]">
                    {category.label}
                  </h3>
                  <span className="text-[11px] text-[#667080] hidden sm:inline">
                    {category.defaultDepartmentSuffix}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#464E5B] line-clamp-2 leading-relaxed">
                  {category.description}
                </p>
              </div>

              <span className="text-xs font-semibold text-[#9E2F10] group-hover:text-[#D9481E] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors">
                <span className="hidden sm:inline">Report</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Public Ward Ledger (Recent Reports) */}
      <section className="space-y-6 pt-2 border-t border-[#E2DDD3]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9E2F10]">Public Ward Ledger</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14181F] mt-1">
              Recent community &amp; reference reports
            </h2>
            <p className="text-sm text-[#464E5B] mt-1 tabular-nums">
              Showing {Math.min(hazards.length, 6)} of {hazards.length} tracked records (
              {liveReportsCount} live citizen · {sampleReportsCount} sample reference).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="text-sm font-semibold text-[#9E2F10] hover:text-[#D9481E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[40px] transition-colors"
          >
            <span>Open full hazard map</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {hazards.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-8 text-center space-y-3">
            <MapPin className="w-6 h-6 text-[#667080] mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#14181F]">No community reports available</p>
            <p className="text-xs text-[#464E5B]">
              Be the first to photograph a local street hazard and pin it for your municipal ward.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="min-h-[42px] px-4 py-2 bg-[#D9481E] hover:bg-[#B83914] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Report Hazard</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {hazards.slice(0, 6).map((report) => {
              const sevStyle = SEVERITY_STYLES[report.severity];
              const isSample = SAMPLE_HAZARD_IDS.has(report.id);

              return (
                <article
                  key={report.id}
                  className="bg-[#FFFFFF] border border-[#E2DDD3] hover:border-[#C9C2B4] transition-colors rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] w-full bg-[#EFECE4] overflow-hidden border-b border-[#EFECE4]">
                    <HazardPhoto
                      src={report.imageUrl}
                      alt={report.title}
                      title={report.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <SeverityBadge severity={report.severity} />
                        <span className="font-mono text-[11px] text-[#667080] tabular-nums">
                          {isSample ? 'Sample' : 'Live'} · {report.id}
                        </span>
                      </div>

                      <h3 className="font-display font-semibold text-base text-[#14181F] leading-snug">
                        {report.title}
                      </h3>

                      <p className="text-xs text-[#464E5B] font-medium">
                        {getCategoryLabel(report.category)} · {report.city} · {report.ward}
                      </p>
                      <p className="text-xs text-[#667080] line-clamp-2">
                        {report.streetAddress}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold ${sevStyle.textClass}`}>
                        {report.status}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectHazard(report, 'analysis')}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#14181F] bg-[#EFECE4] hover:bg-[#E2DDD3] rounded-lg transition-colors whitespace-nowrap"
                        >
                          AI View
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectHazard(report, 'map')}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#9E2F10] bg-[#FDF0EB] hover:bg-[#FCE2D8] rounded-lg transition-colors whitespace-nowrap"
                        >
                          Locate Pin
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

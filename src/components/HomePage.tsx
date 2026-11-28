import { ArrowRight, Camera, FileText, MapPin, ShieldAlert } from 'lucide-react';
import {
  FEATURED_PHOTO_CATEGORIES,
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

export function HomePage({
  hazards,
  onNavigate,
  onStartReportWithCategory,
  onInspectHazard,
}: HomePageProps) {
  const highSeverityCount = hazards.filter(
    (h) => h.severity === 'critical' || h.severity === 'high'
  ).length;
  const featuredHazard = hazards[0];

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 py-2">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-orange-700 tracking-wide">
              Citizen Infrastructure Safety · Indian Cities
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Spot a street hazard. Alert your municipal ward in seconds.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              CivicEye helps citizens photograph potholes, broken streetlights, open manholes,
              damaged roads, garbage dumps, and exposed electrical wires—turning street photos
              into AI severity assessments, municipal complaint letters, and public map pins.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="min-h-[48px] px-6 py-3 bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-600"
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Report Hazard</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="min-h-[48px] px-6 py-3 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-sm sm:text-base rounded-xl inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-500"
            >
              <MapPin className="w-5 h-5 shrink-0 text-slate-600" aria-hidden="true" />
              <span>View Public Hazard Map</span>
            </button>
          </div>
        </div>

        {/* Featured Hazard Visual */}
        <div className="lg:col-span-5">
          {featuredHazard && (
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
              <HazardPhoto
                src={featuredHazard.imageUrl}
                alt={featuredHazard.title}
                title={featuredHazard.title}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent"
              />
              <div className="absolute bottom-0 inset-x-0 p-5 text-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={featuredHazard.severity} size="sm" />
                  <span className="font-mono text-xs text-slate-200 tabular-nums">
                    {featuredHazard.id}
                  </span>
                </div>
                <p className="font-display font-semibold text-base sm:text-lg leading-snug">
                  {featuredHazard.title}
                </p>
                <p className="text-xs text-slate-200">
                  {featuredHazard.ward} · {featuredHazard.city} · {featuredHazard.status}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Civic Overview Strip */}
      <section
        aria-label="Platform overview"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Sample Reports</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 font-display tabular-nums">
            {hazards.length}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs font-medium text-slate-500">High-Severity (Red)</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-red-700 font-display tabular-nums">
            {highSeverityCount}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Cities Covered</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 font-display tabular-nums">
            6
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Avg. Triage Workflow</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 font-display tabular-nums">
            &lt; 30s
          </p>
        </div>
      </section>

      {/* How CivicEye Works */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              How citizen reporting works
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Four clear steps from street photograph to municipal action.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: '01',
              title: 'Capture or Upload',
              desc: 'Snap a live camera photo or upload street evidence with ward location.',
              icon: Camera,
              page: 'report' as PageId,
            },
            {
              step: '02',
              title: 'AI Risk Triage',
              desc: 'Classify the hazard type, severity rating, and safety impact.',
              icon: ShieldAlert,
              page: 'analysis' as PageId,
            },
            {
              step: '03',
              title: 'Complaint Letter',
              desc: 'Generate a ready-to-send letter addressed to the right city department.',
              icon: FileText,
              page: 'letter' as PageId,
            },
            {
              step: '04',
              title: 'Public Map Pin',
              desc: 'Track high-risk red pins and lower-risk yellow pins across Indian wards.',
              icon: MapPin,
              page: 'map' as PageId,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 transition-colors flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                    {item.step}
                  </span>
                  <Icon className="w-5 h-5 text-orange-600" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reportable Hazard Categories */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Select a hazard to report
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Tap any category below to pre-fill a new civic report, or upload any photo for AI auto-detection.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {FEATURED_PHOTO_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onStartReportWithCategory(category.id)}
              className="group text-left bg-white border border-slate-200 hover:border-orange-300 rounded-2xl overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <HazardPhoto
                  src={category.sampleImage}
                  alt={category.label}
                  title={category.label}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-sm text-slate-900">
                    {category.label}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {category.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 pt-1">
                  <span>Report now</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Community Reports */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Recent community reports
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Inspect sample AI assessments, municipal letters, or locate pins on the map.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="text-sm font-semibold text-orange-700 hover:text-orange-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[40px]"
          >
            <span>Open full hazard map</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {hazards.slice(0, 6).map((report) => {
            const sevStyle = SEVERITY_STYLES[report.severity];
            return (
              <article
                key={report.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] w-full bg-slate-100 relative overflow-hidden">
                  <HazardPhoto
                    src={report.imageUrl}
                    alt={report.title}
                    title={report.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <SeverityBadge severity={report.severity} />
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {report.id}
                      </span>
                    </div>

                    <h3 className="font-display font-semibold text-base text-slate-900 leading-snug">
                      {report.title}
                    </h3>

                    <p className="text-xs text-slate-500">
                      {getCategoryLabel(report.category)} · {report.city} · {report.ward}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {report.streetAddress}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className={`text-xs font-medium ${sevStyle.textClass}`}>
                      {report.status}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectHazard(report, 'analysis')}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        AI View
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectHazard(report, 'map')}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors whitespace-nowrap"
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
      </section>
    </div>
  );
}

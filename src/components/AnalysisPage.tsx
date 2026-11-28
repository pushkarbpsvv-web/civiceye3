import { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import {
  HAZARD_CATEGORIES,
  SEVERITY_STYLES,
  getCategoryLabel,
  getRecommendedDepartment,
} from '../data/sampleHazards';
import type { HazardCategory, HazardReport, PageId, SeverityLevel } from '../types/hazard';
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

export function AnalysisPage({ report, onUpdateReport, onNavigate }: AnalysisPageProps) {
  const [showInspectionBox, setShowInspectionBox] = useState(true);
  const sevStyle = SEVERITY_STYLES[report.severity];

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
          <p className="text-xs font-semibold text-orange-700">Step 2 of 3 · AI Assessment</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Annotated Evidence Preview */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Submitted Evidence</span>
            <button
              type="button"
              onClick={() => setShowInspectionBox((prev) => !prev)}
              className="min-h-[34px] px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showInspectionBox ? 'Hide AI Frame' : 'Show AI Frame'}</span>
            </button>
          </div>

          <div className="relative aspect-[4/3] bg-slate-100">
            <HazardPhoto
              src={report.imageUrl}
              alt={report.title}
              title={report.title}
              className="w-full h-full object-cover"
            />
            {showInspectionBox && (
              <div
                aria-hidden="true"
                className={`absolute inset-x-10 inset-y-8 border-2 rounded-lg pointer-events-none ${
                  report.severity === 'critical' || report.severity === 'high'
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-amber-400 bg-amber-400/10'
                }`}
              >
                <span
                  className={`inline-block px-2 py-0.5 text-[11px] font-mono font-semibold text-white rounded-br ${
                    report.severity === 'critical' || report.severity === 'high'
                      ? 'bg-red-600'
                      : 'bg-amber-600'
                  }`}
                >
                  {getCategoryLabel(report.category)} · {report.analysis.confidencePercent}%
                </span>
              </div>
            )}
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
    </div>
  );
}

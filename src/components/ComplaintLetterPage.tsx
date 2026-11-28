import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  Copy,
  Download,
  Edit3,
  Loader2,
  LogIn,
  MapPin,
  Printer,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CITY_MUNICIPAL_CORPS,
  generateComplaintLetterText,
  getCategoryLabel,
} from '../data/sampleHazards';
import type { HazardReport, PageId } from '../types/hazard';
import { SeverityBadge } from './SeverityBadge';

interface ComplaintLetterPageProps {
  report: HazardReport;
  isAlreadyPinned: boolean;
  user: User | null;
  onSignIn: () => void;
  onPinToMap: (report: HazardReport, reporterName: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function ComplaintLetterPage({
  report,
  isAlreadyPinned,
  user,
  onSignIn,
  onPinToMap,
  onNavigate,
}: ComplaintLetterPageProps) {
  const defaultName = report.reporterName && report.reporterName !== 'Concerned Citizen'
    ? report.reporterName
    : user?.displayName || 'Aarav Sharma';

  const [citizenName, setCitizenName] = useState(defaultName);
  const [citizenPhone, setCitizenPhone] = useState('+91 98XXX XXXXX');
  const [isEditingText, setIsEditingText] = useState(false);
  const [customLetterText, setCustomLetterText] = useState(() =>
    generateComplaintLetterText(report, defaultName, '+91 98XXX XXXXX')
  );
  const [copied, setCopied] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && citizenName === 'Aarav Sharma') {
      setCitizenName(user.displayName);
    }
  }, [user, citizenName]);

  // Keep auto-generated letter synced unless the user switched to manual edit mode
  useEffect(() => {
    if (!isEditingText) {
      setCustomLetterText(generateComplaintLetterText(report, citizenName, citizenPhone));
    }
  }, [report, citizenName, citizenPhone, isEditingText]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customLetterText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([customLetterText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CivicEye_Complaint_${report.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePinAndOpenMap = async () => {
    setPinError(null);
    setIsPinning(true);
    try {
      await onPinToMap(report, citizenName);
      onNavigate('map');
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : 'Unable to save report pin. Please try again.'
      );
    } finally {
      setIsPinning(false);
    }
  };

  const cityCorp = CITY_MUNICIPAL_CORPS[report.city];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-orange-700">Step 3 of 3 · Formal Escalation</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Municipal Complaint Letter
          </h1>
          <p className="text-sm text-slate-600">
            Ready to copy, print, or attach to {cityCorp.civicBody} grievance portals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="min-h-[42px] px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to AI Analysis</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar: Citizen Details & Actions */}
        <aside className="lg:col-span-4 space-y-5 no-print">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-semibold text-base text-slate-900">
              Signatory Details
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="citizen-name" className="block text-xs font-semibold text-slate-700">
                Your Name
              </label>
              <input
                id="citizen-name"
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="citizen-phone" className="block text-xs font-semibold text-slate-700">
                Phone / Contact (Optional)
              </label>
              <input
                id="citizen-phone"
                type="text"
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Report Summary</p>
              <p>
                {getCategoryLabel(report.category)} · {report.city}
              </p>
              <div className="pt-1">
                <SeverityBadge severity={report.severity} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            {user ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Signed in as {user.displayName || user.email} — pins save to cloud</span>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-600">
                <p>Sign in with Google to save this hazard pin permanently to the shared city database.</p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="min-h-[36px] px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign in with Google</span>
                </button>
              </div>
            )}

            {pinError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {pinError}
              </div>
            )}

            <button
              type="button"
              disabled={isPinning}
              onClick={() => void handlePinAndOpenMap()}
              className="w-full min-h-[48px] px-4 py-3 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {isPinning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Saving Hazard Pin...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isAlreadyPinned ? 'View on Public Hazard Map' : 'Pin Report & Open Map'}</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[42px] px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="min-h-[42px] px-3 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download .txt</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full min-h-[42px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Formal Letter</span>
            </button>
          </div>
        </aside>

        {/* Right Document Paper Preview */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 no-print">
            <span className="text-xs font-mono text-slate-600">
              Document Preview · {report.id}
            </span>
            <button
              type="button"
              onClick={() => setIsEditingText((prev) => !prev)}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEditingText ? 'Done Editing' : 'Edit Letter Text'}</span>
            </button>
          </div>

          <div className="p-6 sm:p-10">
            {isEditingText ? (
              <textarea
                value={customLetterText}
                onChange={(e) => setCustomLetterText(e.target.value)}
                rows={22}
                aria-label="Editable complaint letter text"
                className="w-full p-4 text-sm font-sans leading-relaxed text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm sm:text-[15px] leading-relaxed text-slate-800">
                {customLetterText}
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

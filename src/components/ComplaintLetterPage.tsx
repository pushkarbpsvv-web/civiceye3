import { useEffect, useMemo, useState } from 'react';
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
  RotateCcw,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  SAMPLE_HAZARDS,
  generateComplaintLetterText,
  getCategoryLabel,
  getCityInfo,
} from '../data/sampleHazards';
import { fetchUserProfileDisplayName } from '../lib/hazardsStore';
import { resolveSignedInUserName } from '../lib/userDisplay';
import type { HazardReport, PageId } from '../types/hazard';
import { SeverityBadge } from './SeverityBadge';

interface ComplaintLetterPageProps {
  report: HazardReport;
  isAlreadyPinned: boolean;
  user: User | null;
  authLoading?: boolean;
  onSignIn: () => void;
  onPinToMap: (report: HazardReport, reporterName: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

const SAMPLE_HAZARD_IDS = new Set(SAMPLE_HAZARDS.map((item) => item.id));

export function ComplaintLetterPage({
  report,
  isAlreadyPinned,
  user,
  authLoading = false,
  onSignIn,
  onPinToMap,
  onNavigate,
}: ComplaintLetterPageProps) {
  const [firestoreProfileName, setFirestoreProfileName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setFirestoreProfileName(null);
      return;
    }
    if (user.displayName?.trim()) {
      setFirestoreProfileName(user.displayName.trim());
      return;
    }
    void fetchUserProfileDisplayName(user)
      .then((name) => {
        if (active && name) {
          setFirestoreProfileName(name);
        }
      })
      .catch(() => {
        // Ignore profile fetch errors; email fallback remains available
      });
    return () => {
      active = false;
    };
  }, [user]);

  const signedInName = useMemo(
    () => resolveSignedInUserName(user, firestoreProfileName),
    [user, firestoreProfileName]
  );

  const resolvedDefaultName = useMemo(() => {
    if (signedInName) {
      return signedInName;
    }
    const isSample = SAMPLE_HAZARD_IDS.has(report.id);
    if (!isSample && report.reporterName && report.reporterName !== 'Concerned Citizen') {
      return report.reporterName;
    }
    return 'Concerned Citizen';
  }, [signedInName, report.id, report.reporterName]);

  const [citizenName, setCitizenName] = useState(resolvedDefaultName);
  const [hasEditedName, setHasEditedName] = useState(false);
  const [citizenPhone, setCitizenPhone] = useState('');
  const [citizenEmail, setCitizenEmail] = useState(() => user?.email ?? '');
  const [hasEditedEmail, setHasEditedEmail] = useState(false);

  const [isEditingText, setIsEditingText] = useState(false);
  const [hasManualLetterEdits, setHasManualLetterEdits] = useState(false);
  const [customLetterText, setCustomLetterText] = useState(() =>
    generateComplaintLetterText(report, resolvedDefaultName, '', user?.email ?? '')
  );
  const [copied, setCopied] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // Reset manual letter edits when viewing a different hazard report
  useEffect(() => {
    setHasManualLetterEdits(false);
    setIsEditingText(false);
  }, [report.id]);

  // Keep signatory name synced with logged-in Firebase user unless manually edited
  useEffect(() => {
    if (!hasEditedName) {
      setCitizenName(resolvedDefaultName);
    }
  }, [resolvedDefaultName, hasEditedName]);

  // Keep email synced with logged-in Firebase user unless manually edited
  useEffect(() => {
    if (!hasEditedEmail) {
      setCitizenEmail(user?.email ?? '');
    }
  }, [user, hasEditedEmail]);

  // Sync generated letter text unless user has made manual text edits
  useEffect(() => {
    if (!hasManualLetterEdits) {
      setCustomLetterText(
        generateComplaintLetterText(report, citizenName, citizenPhone, citizenEmail)
      );
    }
  }, [report, citizenName, citizenPhone, citizenEmail, hasManualLetterEdits]);

  const handleUseAccountName = () => {
    if (!signedInName) return;
    setHasEditedName(false);
    setCitizenName(signedInName);
    if (user?.email) {
      setHasEditedEmail(false);
      setCitizenEmail(user.email);
    }
  };

  const handleResetDraft = () => {
    setHasManualLetterEdits(false);
    setIsEditingText(false);
    setCustomLetterText(
      generateComplaintLetterText(report, citizenName, citizenPhone, citizenEmail)
    );
  };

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
      await onPinToMap(report, citizenName.trim() || resolvedDefaultName);
      onNavigate('map');
    } catch (err) {
      setPinError(
        err instanceof Error ? err.message : 'Unable to save report pin. Please try again.'
      );
    } finally {
      setIsPinning(false);
    }
  };

  const cityCorp = getCityInfo(report.city, report.lat, report.lng);

  return (
    <div className="space-y-8 pb-10">
      {/* Page Header (hidden in print) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6 no-print">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9E2F10]">
            Step 3 of 3 · Formal Escalation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[#14181F]">
            Municipal Complaint Letter
          </h1>
          <p className="text-sm sm:text-base text-[#464E5B] max-w-2xl">
            Formatted for {cityCorp.civicBody} grievance portals, physical ward submission, or PDF
            printing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="min-h-[44px] px-4 py-2 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#464E5B]" aria-hidden="true" />
          <span>Back to AI Analysis</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Sidebar: Citizen Details & Dispatch Controls (hidden in print) */}
        <aside className="lg:col-span-4 space-y-5 no-print">
          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                  01
                </span>
                <h2 className="font-display font-semibold text-sm sm:text-base text-[#14181F]">
                  Signatory Details
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080]">
                Sender
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="citizen-name" className="block text-xs font-semibold text-[#14181F]">
                    Your Name
                  </label>
                  {signedInName && hasEditedName && citizenName !== signedInName && (
                    <button
                      type="button"
                      onClick={handleUseAccountName}
                      className="text-[11px] font-semibold text-[#9E2F10] hover:text-[#D9481E] underline"
                    >
                      Use account name
                    </button>
                  )}
                </div>
                <input
                  id="citizen-name"
                  type="text"
                  value={citizenName}
                  onChange={(e) => {
                    setHasEditedName(true);
                    setCitizenName(e.target.value);
                  }}
                  placeholder="Enter your full name"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                />
                {authLoading ? (
                  <p className="text-[11px] text-[#667080]">Checking signed-in account...</p>
                ) : signedInName ? (
                  <p className="text-[11px] text-[#065F46]">
                    Detected from Google account: <span className="font-semibold">{signedInName}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-[#667080]">
                    Sign in below to auto-fill your verified name and email.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="citizen-phone" className="block text-xs font-semibold text-[#14181F]">
                  Phone / Contact <span className="font-normal text-[#667080]">(Optional)</span>
                </label>
                <input
                  id="citizen-phone"
                  type="tel"
                  value={citizenPhone}
                  onChange={(e) => setCitizenPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="citizen-email" className="block text-xs font-semibold text-[#14181F]">
                  Email Address <span className="font-normal text-[#667080]">(Optional)</span>
                </label>
                <input
                  id="citizen-email"
                  type="email"
                  value={citizenEmail}
                  onChange={(e) => {
                    setHasEditedEmail(true);
                    setCitizenEmail(e.target.value);
                  }}
                  placeholder="e.g. citizen@example.com"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
                />
              </div>

              <div className="pt-3 border-t border-[#E2DDD3] space-y-2 text-xs text-[#464E5B]">
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] font-semibold text-[#667080]">
                  Attached Case Summary
                </p>
                <p className="font-semibold text-[#14181F]">
                  {getCategoryLabel(report.category)} · {report.city}
                </p>
                <p className="text-[#464E5B]">{report.ward}</p>
                <p className="font-mono text-[11px] text-[#667080] tabular-nums">
                  {report.coordinatesLabel}
                </p>
                <div className="pt-1">
                  <SeverityBadge severity={report.severity} />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#9E2F10] tabular-nums">
                  02
                </span>
                <h2 className="font-display font-semibold text-sm sm:text-base text-[#14181F]">
                  Dispatch &amp; Export
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#667080]">
                Actions
              </span>
            </div>

            <div className="p-5 space-y-3">
              {user ? (
                <div className="flex items-center gap-2 text-xs text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl px-3 py-2.5">
                  <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Signed in as {signedInName || user.email} — pins save to cloud
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD3] space-y-2.5 text-xs text-[#464E5B]">
                  <p className="leading-relaxed">
                    Sign in with Google to auto-fill your name and save this hazard pin permanently
                    to the shared city database.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="min-h-[38px] px-3 py-1.5 bg-[#14181F] hover:bg-[#2A313D] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign in with Google</span>
                  </button>
                </div>
              )}

              {pinError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FDECEC] border border-[#E5A4A4] text-xs text-[#7F1D1D]"
                >
                  {pinError}
                </div>
              )}

              <button
                type="button"
                disabled={isPinning}
                onClick={() => void handlePinAndOpenMap()}
                className="w-full min-h-[48px] px-4 py-3 bg-[#D9481E] hover:bg-[#B83914] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
              >
                {isPinning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Saving Hazard Pin...</span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isAlreadyPinned ? 'View on Public Hazard Map' : 'Pin Report & Open Map'}
                    </span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[42px] px-3 py-2 bg-[#14181F] hover:bg-[#2A313D] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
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
                  className="min-h-[42px] px-3 py-2 bg-[#FFFFFF] hover:bg-[#EFECE4] text-[#14181F] border border-[#C9C2B4] text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-4 h-4 text-[#464E5B]" aria-hidden="true" />
                  <span>Download .txt</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full min-h-[42px] px-4 py-2 bg-[#EFECE4] hover:bg-[#E2DDD3] text-[#14181F] border border-[#E2DDD3] text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4 text-[#464E5B]" aria-hidden="true" />
                <span>Print Formal Letter</span>
              </button>
            </div>
          </section>
        </aside>

        {/* Right Document Paper Sheet (clean print output) */}
        <section className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl overflow-hidden print:border-0 print:rounded-none">
          <div className="px-5 py-3.5 border-b border-[#E2DDD3] bg-[#FCFBF8] flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#14181F] tabular-nums">
                {report.id}
              </span>
              <span className="text-[#C9C2B4]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#667080] truncate">
                {isEditingText
                  ? 'Editing manual draft'
                  : hasManualLetterEdits
                    ? 'Custom edited letter'
                    : 'Official complaint letter preview'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasManualLetterEdits && (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#464E5B] bg-[#EFECE4] hover:bg-[#E2DDD3] rounded-lg inline-flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Draft</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditingText((prev) => !prev)}
                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#14181F] bg-[#FFFFFF] border border-[#C9C2B4] hover:bg-[#EFECE4] rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#464E5B]" aria-hidden="true" />
                <span>{isEditingText ? 'Done Editing' : 'Edit Letter Text'}</span>
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-10 print:p-0">
            {isEditingText ? (
              <textarea
                value={customLetterText}
                onChange={(e) => {
                  setHasManualLetterEdits(true);
                  setCustomLetterText(e.target.value);
                }}
                rows={22}
                aria-label="Editable complaint letter text"
                className="w-full p-4 text-sm font-sans leading-relaxed text-[#14181F] bg-[#FCFBF8] border border-[#C9C2B4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D9481E]"
              />
            ) : (
              <div className="space-y-6">
                <div className="pb-4 border-b border-[#E2DDD3] flex flex-wrap items-baseline justify-between gap-2 print:border-slate-300">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#667080] print:text-slate-600">
                      Civic Infrastructure Grievance Dispatch
                    </p>
                    <p className="font-display font-bold text-base text-[#14181F] mt-0.5 print:text-black">
                      {cityCorp.civicBody}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#464E5B] tabular-nums print:text-black">
                    Ref: {report.id}
                  </span>
                </div>

                <pre className="whitespace-pre-wrap font-sans text-sm sm:text-[15px] leading-[1.7] text-[#14181F] print:text-black print:text-[12pt] print:leading-[1.55]">
                  {customLetterText}
                </pre>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

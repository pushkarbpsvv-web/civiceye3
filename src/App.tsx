import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnalysisPage } from './components/AnalysisPage';
import { ComplaintLetterPage } from './components/ComplaintLetterPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Hazard3DPage } from './components/Hazard3DPage';
import { HazardMapPage } from './components/HazardMapPage';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ReportPage } from './components/ReportPage';
import {
  SAMPLE_HAZARDS,
  getCategoryLabel,
  getCityInfo,
  normalizeCityName,
} from './data/sampleHazards';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  ensureUserProfile,
  saveHazardToFirestore,
  subscribeToPublicHazards,
  updateHazardStatusInFirestore,
} from './lib/hazardsStore';
import {
  formatCoordinatesLabel,
  isValidLatitude,
  isValidLongitude,
  parseCoordinatesInput,
} from './lib/location';
import { resolveSignedInUserName } from './lib/userDisplay';
import type {
  AIAnalysisResult,
  HazardCategory,
  HazardReport,
  HazardStatus,
  PageId,
  ReportDraft,
} from './types/hazard';

const INITIAL_DRAFT: ReportDraft = {
  imageUrl: '/src/assets/images/hazard_pothole_road_1795870356773.jpg',
  imageName: 'pothole_sample.jpg',
  selectedCategory: 'auto',
  city: 'Bengaluru',
  citySource: 'preset',
  ward: '',
  streetAddress: '',
  coordinatesLabel: '',
  coordinateSource: 'unset',
  citizenNotes: '',
};

function resolveReportCoordinates(
  draft: ReportDraft,
  fallbackLat: number,
  fallbackLng: number
): { lat: number; lng: number } {
  if (
    typeof draft.lat === 'number' &&
    typeof draft.lng === 'number' &&
    isValidLatitude(draft.lat) &&
    isValidLongitude(draft.lng)
  ) {
    return { lat: draft.lat, lng: draft.lng };
  }

  const parsed = parseCoordinatesInput(draft.coordinatesLabel);
  if (parsed) {
    return parsed;
  }

  return {
    lat: fallbackLat,
    lng: fallbackLng,
  };
}

function mergeHazardLists(
  firestoreItems: HazardReport[],
  sessionItems: HazardReport[]
): HazardReport[] {
  const seen = new Set<string>();
  const combined: HazardReport[] = [];

  for (const list of [firestoreItems, sessionItems, SAMPLE_HAZARDS]) {
    for (const item of list) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
  }
  return combined;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [firestoreHazards, setFirestoreHazards] = useState<HazardReport[]>([]);
  const [sessionHazards, setSessionHazards] = useState<HazardReport[]>([]);
  const [draft, setDraft] = useState<ReportDraft>(INITIAL_DRAFT);
  const [activeReport, setActiveReport] = useState<HazardReport>(SAMPLE_HAZARDS[0]);
  const [selectedMapHazardId, setSelectedMapHazardId] = useState<string | null>(
    SAMPLE_HAZARDS[0].id
  );

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [appNotice, setAppNotice] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const hazards = useMemo(
    () => mergeHazardLists(firestoreHazards, sessionHazards),
    [firestoreHazards, sessionHazards]
  );

  // Listen for Case A Google Maps Platform quota / auth failures
  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Subscribe to Firebase Auth state & sync citizen profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        void ensureUserProfile(nextUser).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener for public hazard reports (attached once auth state is ready)
  useEffect(() => {
    if (authLoading) return;
    const unsubscribe = subscribeToPublicHazards(
      (reports) => {
        setFirestoreHazards(reports);
      },
      (err) => {
        console.warn('Firestore public hazards listener warning:', err.message);
      }
    );
    return () => unsubscribe();
  }, [authLoading, user?.uid]);

  // Hydrate any session-submitted reports from our Express backend
  useEffect(() => {
    fetch('/api/hazards')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reports?: HazardReport[] } | null) => {
        if (data?.reports && Array.isArray(data.reports) && data.reports.length > 0) {
          setSessionHazards(data.reports);
        }
      })
      .catch(() => {
        // Sample + Firestore data remain available
      });
  }, []);

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = async () => {
    if (isSigningIn) return;
    setAppNotice(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const authErr = err as { code?: string; message?: string };
      const code = authErr?.code || '';
      const message = authErr?.message || 'Google Sign-In did not complete.';
      console.error('Google Sign-In error:', code || message, err);

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        message.includes('popup-closed-by-user')
      ) {
        return;
      }

      if (code === 'auth/popup-blocked') {
        setAppNotice(
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAppNotice(
          'This preview domain is not yet authorized in Firebase Authentication. Reload the app or check authorized domains in Firebase Console.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAppNotice(
          'Google Sign-In is not enabled in the linked Firebase project. Enable the Google provider in Firebase Console > Authentication.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAppNotice(
          'Network error while connecting to Google Sign-In. Please check your connection and try again.'
        );
      } else {
        setAppNotice(
          `Unable to complete Google Sign-In${code ? ` (${code})` : ''}. Please allow popups and try again.`
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAppNotice(null);
    try {
      await signOut(auth);
    } catch {
      setAppNotice('Unable to sign out right now.');
    }
  };

  const handleStartReportWithCategory = (category: HazardCategory) => {
    setDraft((prev) => ({
      ...prev,
      selectedCategory: category,
    }));
    navigateTo('report');
  };

  const handleStartReportInCity = (city: string, lat?: number, lng?: number) => {
    setDraft((prev) => ({
      ...prev,
      city,
      citySource: 'preset',
      cityLat: lat,
      cityLng: lng,
    }));
    navigateTo('report');
  };

  const handleRunAnalysis = async () => {
    const normalizedCity = normalizeCityName(draft.city) || 'Bengaluru';
    const cityInfo = getCityInfo(
      normalizedCity,
      draft.cityLat ?? draft.lat,
      draft.cityLng ?? draft.lng
    );
    const { lat, lng } = resolveReportCoordinates(draft, cityInfo.lat, cityInfo.lng);
    const formattedCoords = formatCoordinatesLabel(lat, lng);

    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageUrl: draft.imageUrl,
        city: normalizedCity,
        ward: draft.ward,
        streetAddress: draft.streetAddress,
        coordinatesLabel: draft.coordinatesLabel ? formattedCoords : '',
        lat: draft.coordinateSource && draft.coordinateSource !== 'unset' ? lat : undefined,
        lng: draft.coordinateSource && draft.coordinateSource !== 'unset' ? lng : undefined,
        citizenNotes: draft.citizenNotes,
        selectedCategory: draft.selectedCategory,
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      analysis?: AIAnalysisResult;
      error?: string;
    } | null;

    if (!response.ok || !payload?.analysis) {
      throw new Error(
        payload?.error || `AI analysis failed (${response.status}). Please try again.`
      );
    }

    const analysis = payload.analysis;
    const cityCode =
      normalizedCity
        .replace(/[^a-zA-Z]/g, '')
        .slice(0, 3)
        .toUpperCase() || 'IND';
    const randomNum = Math.floor(1000 + Math.random() * 8999);
    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newReport: HazardReport = {
      id: `CE-${cityCode}-${randomNum}`,
      category: analysis.detectedCategory,
      title:
        analysis.hazardTitle ||
        `${getCategoryLabel(analysis.detectedCategory)} at ${draft.streetAddress}`,
      severity: analysis.severity,
      status: 'Reported',
      city: normalizedCity,
      ward: draft.ward.trim() || cityInfo.defaultWard,
      streetAddress: draft.streetAddress.trim(),
      coordinatesLabel: formattedCoords,
      lat,
      lng,
      imageUrl: draft.imageUrl,
      reportedAt: `Today · ${nowLabel}`,
      reporterName: resolveSignedInUserName(user) || 'Concerned Citizen',
      reporterUid: user?.uid,
      isPublic: true,
      citizenNotes: draft.citizenNotes,
      analysis,
    };

    setActiveReport(newReport);
    navigateTo('analysis');
  };

  const handleUpdateActiveReport = (updated: HazardReport) => {
    setActiveReport(updated);
    setSessionHazards((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handlePinToMap = async (report: HazardReport, reporterName: string) => {
    setAppNotice(null);
    let finalized: HazardReport = {
      ...report,
      reporterName: reporterName.trim() || report.reporterName,
      isPublic: true,
    };

    if (user) {
      try {
        finalized = await saveHazardToFirestore(finalized, user);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to save to cloud database.';
        setAppNotice(msg);
      }
    }

    setActiveReport(finalized);
    setSelectedMapHazardId(finalized.id);

    setSessionHazards((prev) => {
      const exists = prev.some((item) => item.id === finalized.id);
      if (exists) {
        return prev.map((item) => (item.id === finalized.id ? finalized : item));
      }
      return [finalized, ...prev];
    });

    fetch('/api/hazards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalized),
    }).catch(() => {
      // Ignore transient network errors if offline
    });
  };

  const handleUpdateHazardStatus = async (hazardId: string, status: HazardStatus) => {
    setAppNotice(null);
    setSessionHazards((prev) =>
      prev.map((item) => (item.id === hazardId ? { ...item, status } : item))
    );
    if (activeReport.id === hazardId) {
      setActiveReport((prev) => ({ ...prev, status }));
    }
    if (user) {
      try {
        await updateHazardStatusInFirestore(hazardId, status);
      } catch (err) {
        setAppNotice(
          err instanceof Error ? err.message : 'Could not update hazard status in Firestore.'
        );
      }
    }
  };

  const handleInspectHazard = (
    report: HazardReport,
    targetPage: 'analysis' | 'letter' | 'map'
  ) => {
    setActiveReport(report);
    if (targetPage === 'map') {
      setSelectedMapHazardId(report.id);
    }
    navigateTo(targetPage);
  };

  const isActiveReportPinned = hazards.some((item) => item.id === activeReport.id);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#14181F]">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm no-print">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar
          currentPage={currentPage}
          onNavigate={navigateTo}
          user={user}
          authLoading={authLoading}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />

        {appNotice && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 no-print">
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-[#FEF7DF] border border-[#E5C97B] text-xs sm:text-sm text-[#7C4D07] flex items-center justify-between gap-3"
            >
              <span>{appNotice}</span>
              <button
                type="button"
                onClick={() => setAppNotice(null)}
                className="text-xs font-semibold underline hover:text-[#14181F] shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-24 md:pb-14">
          {currentPage === 'home' && (
            <HomePage
              hazards={hazards}
              onNavigate={navigateTo}
              onStartReportWithCategory={handleStartReportWithCategory}
              onInspectHazard={handleInspectHazard}
            />
          )}

          {currentPage === 'report' && (
            <ReportPage
              draft={draft}
              onUpdateDraft={setDraft}
              onRunAnalysis={handleRunAnalysis}
            />
          )}

          {currentPage === 'analysis' && (
            <AnalysisPage
              report={activeReport}
              onUpdateReport={handleUpdateActiveReport}
              onNavigate={navigateTo}
            />
          )}

          {currentPage === 'letter' && (
            <ComplaintLetterPage
              report={activeReport}
              isAlreadyPinned={isActiveReportPinned}
              user={user}
              authLoading={authLoading}
              onSignIn={() => void handleSignIn()}
              onPinToMap={handlePinToMap}
              onNavigate={navigateTo}
            />
          )}

          {currentPage === 'map' && (
            <HazardMapPage
              hazards={hazards}
              selectedHazardId={selectedMapHazardId}
              currentUserUid={user?.uid}
              onSelectHazard={(id) => setSelectedMapHazardId(id)}
              onInspectHazard={(report, page) => handleInspectHazard(report, page)}
              onUpdateHazardStatus={handleUpdateHazardStatus}
              onReportInCity={handleStartReportInCity}
              onNavigate={navigateTo}
            />
          )}

          {currentPage === 'scene3d' && (
            <Hazard3DPage onReportCategory={handleStartReportWithCategory} />
          )}
        </main>

        <footer className="hidden md:block border-t border-[#E2DDD3] bg-[#FCFBF8] no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between gap-6 text-xs text-[#464E5B]">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-sm text-[#14181F]">CivicEye</span>
              <span className="text-[#C9C2B4]" aria-hidden="true">/</span>
              <span>Citizen Infrastructure Safety &amp; Ward Dispatch for Indian Cities</span>
            </div>
            <div className="flex items-center gap-6 font-medium">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="hover:text-[#14181F] transition-colors"
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => navigateTo('report')}
                className="hover:text-[#14181F] transition-colors"
              >
                Report Hazard
              </button>
              <button
                type="button"
                onClick={() => navigateTo('map')}
                className="hover:text-[#14181F] transition-colors"
              >
                Public Map
              </button>
              <button
                type="button"
                onClick={() => navigateTo('scene3d')}
                className="hover:text-[#14181F] transition-colors"
              >
                3D Inspector
              </button>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

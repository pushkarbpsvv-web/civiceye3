import { useEffect, useState } from 'react';
import { AnalysisPage } from './components/AnalysisPage';
import { ComplaintLetterPage } from './components/ComplaintLetterPage';
import { HazardMapPage } from './components/HazardMapPage';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ReportPage } from './components/ReportPage';
import {
  CITY_MUNICIPAL_CORPS,
  SAMPLE_HAZARDS,
  buildSimulatedAIAnalysis,
  getCategoryLabel,
} from './data/sampleHazards';
import type {
  HazardCategory,
  HazardReport,
  PageId,
  ReportDraft,
} from './types/hazard';

const INITIAL_DRAFT: ReportDraft = {
  imageUrl: '/src/assets/images/hazard_pothole_road_1795870356773.jpg',
  imageName: 'pothole_sample.jpg',
  selectedCategory: 'auto',
  city: 'Bengaluru',
  ward: CITY_MUNICIPAL_CORPS.Bengaluru.defaultWard,
  streetAddress: '100 Feet Road near Indiranagar 12th Main',
  coordinatesLabel: CITY_MUNICIPAL_CORPS.Bengaluru.sampleCoords,
  citizenNotes: 'Deep waterlogged pothole on the left lane slowing morning two-wheelers.',
};

function parseCoordinatesOrCityCenter(
  coordsLabel: string,
  fallbackLat: number,
  fallbackLng: number
): { lat: number; lng: number } {
  const matches = coordsLabel.match(/(\d+\.\d+)/g);
  if (matches && matches.length >= 2) {
    const lat = Number.parseFloat(matches[0]);
    const lng = Number.parseFloat(matches[1]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat > 6 && lat < 38 && lng > 68 && lng < 98) {
      return { lat, lng };
    }
  }
  // Slight offset so new sample pins do not stack directly on top of the city center marker
  const jitterLat = ((Math.random() - 0.5) * 0.025);
  const jitterLng = ((Math.random() - 0.5) * 0.025);
  return {
    lat: Number((fallbackLat + jitterLat).toFixed(4)),
    lng: Number((fallbackLng + jitterLng).toFixed(4)),
  };
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [hazards, setHazards] = useState<HazardReport[]>(SAMPLE_HAZARDS);
  const [draft, setDraft] = useState<ReportDraft>(INITIAL_DRAFT);
  const [activeReport, setActiveReport] = useState<HazardReport>(SAMPLE_HAZARDS[0]);
  const [selectedMapHazardId, setSelectedMapHazardId] = useState<string | null>(
    SAMPLE_HAZARDS[0].id
  );

  // Optionally hydrate any session-submitted reports from our lightweight Express backend
  useEffect(() => {
    fetch('/api/hazards')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reports?: HazardReport[] } | null) => {
        if (data?.reports && Array.isArray(data.reports) && data.reports.length > 0) {
          setHazards((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const newOnes = data.reports!.filter((r) => !existingIds.has(r.id));
            return [...newOnes, ...prev];
          });
        }
      })
      .catch(() => {
        // Offline or static preview: sample data remains ready immediately
      });
  }, []);

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartReportWithCategory = (category: HazardCategory) => {
    setDraft((prev) => ({
      ...prev,
      selectedCategory: category,
    }));
    navigateTo('report');
  };

  const handleRunAnalysis = () => {
    const analysis = buildSimulatedAIAnalysis(draft);
    const cityInfo = CITY_MUNICIPAL_CORPS[draft.city];
    const { lat, lng } = parseCoordinatesOrCityCenter(
      draft.coordinatesLabel,
      cityInfo.lat,
      cityInfo.lng
    );
    const cityCode = draft.city.slice(0, 3).toUpperCase();
    const randomNum = Math.floor(1000 + Math.random() * 8999);

    const newReport: HazardReport = {
      id: `CE-${cityCode}-${randomNum}`,
      category: analysis.detectedCategory,
      title: `${getCategoryLabel(analysis.detectedCategory)} at ${draft.streetAddress}`,
      severity: analysis.severity,
      status: 'Reported',
      city: draft.city,
      ward: draft.ward || cityInfo.defaultWard,
      streetAddress: draft.streetAddress,
      coordinatesLabel: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
      lat,
      lng,
      imageUrl: draft.imageUrl,
      reportedAt: '28 Nov 2026 · Just now',
      reporterName: 'Concerned Citizen',
      citizenNotes: draft.citizenNotes,
      analysis,
    };

    setActiveReport(newReport);
    navigateTo('analysis');
  };

  const handleUpdateActiveReport = (updated: HazardReport) => {
    setActiveReport(updated);
    setHazards((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handlePinToMap = (report: HazardReport, reporterName: string) => {
    const finalized: HazardReport = {
      ...report,
      reporterName: reporterName.trim() || report.reporterName,
    };

    setActiveReport(finalized);
    setSelectedMapHazardId(finalized.id);

    setHazards((prev) => {
      const exists = prev.some((item) => item.id === finalized.id);
      if (exists) {
        return prev.map((item) => (item.id === finalized.id ? finalized : item));
      }
      return [finalized, ...prev];
    });

    // Best-effort save to simple Express in-memory endpoint
    fetch('/api/hazards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalized),
    }).catch(() => {
      // Ignore network errors in static/offline mode
    });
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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar currentPage={currentPage} onNavigate={navigateTo} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-20 md:pb-12">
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
            onPinToMap={handlePinToMap}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'map' && (
          <HazardMapPage
            hazards={hazards}
            selectedHazardId={selectedMapHazardId}
            onSelectHazard={(id) => setSelectedMapHazardId(id)}
            onInspectHazard={(report, page) => handleInspectHazard(report, page)}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 bg-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between text-xs text-slate-500">
          <span>CivicEye · Citizen Hazard Reporting for Indian Cities</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigateTo('report')}
              className="hover:text-slate-800 transition-colors"
            >
              Report Hazard
            </button>
            <button
              type="button"
              onClick={() => navigateTo('map')}
              className="hover:text-slate-800 transition-colors"
            >
              Public Map
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

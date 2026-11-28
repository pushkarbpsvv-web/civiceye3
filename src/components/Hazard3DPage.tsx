import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Layers, Moon, Sun } from 'lucide-react';
import {
  CivicSceneManager,
  type CameraPresetId,
  type LightingPresetId,
} from '../three/CivicSceneManager';
import { HAZARD_MODELS, type HazardModelId } from '../three/hazardModels';

interface Hazard3DPageProps {
  onReportCategory: (category: HazardModelId) => void;
}

export function Hazard3DPage({ onReportCategory }: Hazard3DPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<CivicSceneManager | null>(null);

  const [selectedModel, setSelectedModel] = useState<HazardModelId>('open-manhole');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric');
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>('daylight');
  const [explodePercent, setExplodePercent] = useState(0);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new CivicSceneManager(container, 'open-manhole', (lost) => {
      setContextLost(lost);
    });
    managerRef.current = manager;

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setControlsCollapsed((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleModelChange = (id: HazardModelId) => {
    setSelectedModel(id);
    managerRef.current?.setModel(id);
  };

  const handleCameraChange = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    managerRef.current?.setCameraPreset(preset);
  };

  const handleLightingChange = (preset: LightingPresetId) => {
    setLightingPreset(preset);
    managerRef.current?.setLightingPreset(preset);
  };

  const handleExplodeChange = (pct: number) => {
    setExplodePercent(pct);
    managerRef.current?.setExplodeFactor(pct / 100);
  };

  const activeMeta = HAZARD_MODELS.find((m) => m.id === selectedModel) ?? HAZARD_MODELS[0];

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Interactive 3D Hazard Inspector
          </h1>
          <p className="text-sm text-slate-600">
            Drag to orbit, scroll to zoom, and separate structural street layers in 3D before ward dispatch.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onReportCategory(selectedModel)}
          className="min-h-[42px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Report This Hazard Type
        </button>
      </div>

      {/* Dedicated 3D Viewport Container — 100% unobstructed center, no backdrop-filter over WebGL */}
      <div className="relative w-full h-[540px] sm:h-[620px] rounded-2xl overflow-hidden border border-slate-300 bg-slate-900">
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive Three.js 3D civic hazard scene"
        />

        {/* Minimal Top-Left Spec Badge (No side panels, no pulsating dots) */}
        <div className="pointer-events-none absolute top-4 left-4 max-w-xs sm:max-w-sm rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 py-2.5 text-white">
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span
              className={
                activeMeta.severityTone === 'red' ? 'text-red-400' : 'text-amber-300'
              }
            >
              {activeMeta.severityLabel}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-300 truncate">{activeMeta.department}</span>
          </div>
          <p className="font-display font-semibold text-sm mt-0.5 leading-snug">
            {activeMeta.title}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug hidden sm:block">
            {activeMeta.summary}
          </p>
        </div>

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/95 text-white p-6 text-center">
            <p className="text-sm font-medium">
              3D graphics context paused. Waiting for WebGL restoration...
            </p>
          </div>
        )}

        {/* Collapsible Bottom Control Dock */}
        <div
          className={`absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(920px,94%)] transition-transform duration-200 z-10 ${
            controlsCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setControlsCollapsed((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-t-xl bg-slate-900 text-slate-200 hover:text-white border border-b-0 border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {controlsCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hide Controls (H)</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-700 p-3 sm:px-4 sm:py-3 text-white flex flex-wrap items-center justify-between gap-3">
            {/* Hazard Model Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {HAZARD_MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModelChange(m.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {m.id === 'open-manhole'
                      ? 'Manhole'
                      : m.id === 'exposed-wires'
                        ? 'Live Wires'
                        : m.id === 'pothole'
                          ? 'Pothole'
                          : 'Streetlight'}
                  </button>
                );
              })}
            </div>

            {/* Exploded View Slider */}
            <label className="flex items-center gap-2 text-xs text-slate-300 font-medium">
              <Layers className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Explode {explodePercent}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodePercent}
                onChange={(e) => handleExplodeChange(Number(e.target.value))}
                className="w-20 sm:w-24 accent-orange-500 cursor-pointer"
                aria-label="Explode 3D street layers"
              />
            </label>

            {/* Camera & Lighting Presets */}
            <div className="flex items-center gap-1.5">
              {(['isometric', 'street', 'top'] as CameraPresetId[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleCameraChange(preset)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                    cameraPreset === preset
                      ? 'bg-white text-slate-900'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {preset}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  handleLightingChange(lightingPreset === 'daylight' ? 'dusk' : 'daylight')
                }
                aria-label="Toggle daylight or dusk lighting"
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
              >
                {lightingPreset === 'daylight' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dusk</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Day</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

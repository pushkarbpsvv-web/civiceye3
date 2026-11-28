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
    <div className="space-y-6 pb-8">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#9E2F10]">
            Structural Engineering View · WebGL
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em] text-[#14181F]">
            Interactive 3D Hazard Inspector
          </h1>
          <p className="text-sm sm:text-base text-[#464E5B] max-w-2xl">
            Drag to orbit, scroll to zoom, and separate structural street layers in 3D to examine
            subsurface risk before ward dispatch.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onReportCategory(selectedModel)}
          className="min-h-[44px] px-4 py-2.5 bg-[#D9481E] hover:bg-[#B83914] text-white text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#D9481E]"
        >
          Report This Hazard Type
        </button>
      </div>

      {/* Dedicated 3D Viewport Container — 100% unobstructed center, strictly no backdrop-filter over WebGL */}
      <div className="relative w-full h-[540px] sm:h-[620px] rounded-2xl overflow-hidden border border-[#C9C2B4] bg-[#14181F]">
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive Three.js 3D civic hazard scene"
        />

        {/* Minimal Top-Left Spec Badge (solid background, no backdrop-filter) */}
        <div className="pointer-events-none absolute top-4 left-4 max-w-xs sm:max-w-sm rounded-xl bg-[#14181F]/95 border border-[#2F3744] px-4 py-3 text-white">
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold">
            <span
              className={
                activeMeta.severityTone === 'red' ? 'text-[#FCA5A5]' : 'text-[#FDE68A]'
              }
            >
              {activeMeta.severityLabel}
            </span>
            <span className="text-[#667080]" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-300 truncate">{activeMeta.department}</span>
          </div>
          <p className="font-display font-semibold text-sm sm:text-base mt-1 leading-snug text-white">
            {activeMeta.title}
          </p>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed hidden sm:block">
            {activeMeta.summary}
          </p>
        </div>

        {/* Top-Right Interaction Hint Legend (solid background, no backdrop-filter) */}
        <div className="pointer-events-none hidden md:block absolute top-4 right-4 rounded-xl bg-[#14181F]/90 border border-[#2F3744] px-3.5 py-2 text-[11px] font-mono text-slate-300">
          Drag: Orbit · Scroll: Zoom · Key H: Controls
        </div>

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#14181F] text-white p-6 text-center">
            <p className="text-sm font-medium">
              3D graphics context paused. Waiting for WebGL restoration...
            </p>
          </div>
        )}

        {/* Collapsible Bottom Control Dock (solid background, no backdrop-filter) */}
        <div
          className={`absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(920px,94%)] transition-transform duration-200 z-10 ${
            controlsCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setControlsCollapsed((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-t-xl bg-[#14181F] text-slate-200 hover:text-white border border-b-0 border-[#2F3744] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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

          <div className="rounded-2xl bg-[#14181F] border border-[#2F3744] p-3 sm:px-4 sm:py-3 text-white flex flex-wrap items-center justify-between gap-3">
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
                        ? 'bg-[#D9481E] text-white'
                        : 'bg-[#222934] text-slate-300 hover:bg-[#2F3744] hover:text-white'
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
            <label className="flex items-center gap-2 text-xs text-slate-200 font-medium">
              <Layers className="w-3.5 h-3.5 text-[#F28B6B] shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap font-mono tabular-nums">
                Explode {explodePercent}%
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodePercent}
                onChange={(e) => handleExplodeChange(Number(e.target.value))}
                className="w-20 sm:w-24 accent-[#D9481E] cursor-pointer"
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
                      ? 'bg-[#F7F5F0] text-[#14181F]'
                      : 'bg-[#222934] text-slate-300 hover:bg-[#2F3744] hover:text-white'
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
                className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#222934] hover:bg-[#2F3744] text-slate-200 inline-flex items-center gap-1 whitespace-nowrap transition-colors"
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

      {/* Inspectable 3D Model Legend Strip below viewport */}
      <section aria-label="3D hazard model legend" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {HAZARD_MODELS.map((model) => {
          const isSelected = selectedModel === model.id;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => handleModelChange(model.id)}
              className={`text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9481E] ${
                isSelected
                  ? 'bg-[#FDF0EB] border-[#D9481E]'
                  : 'bg-[#FFFFFF] border-[#E2DDD3] hover:border-[#C9C2B4]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[10px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded border ${
                    model.severityTone === 'red'
                      ? 'bg-[#FDECEC] text-[#7F1D1D] border-[#E5A4A4]'
                      : 'bg-[#FEF7DF] text-[#7C4D07] border-[#E5C97B]'
                  }`}
                >
                  {model.severityLabel}
                </span>
                {isSelected && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#9E2F10] font-semibold">
                    Active
                  </span>
                )}
              </div>
              <div>
                <p className="font-display font-semibold text-sm text-[#14181F]">
                  {model.title}
                </p>
                <p className="text-xs text-[#464E5B] mt-1 leading-relaxed">
                  {model.department}
                </p>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}

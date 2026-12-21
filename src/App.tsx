/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
} from 'lucide-react';
import {
  createLayoutScene,
  type LayoutSceneAPI,
  type LightingPreset,
  type NavMode,
} from './scene/createLayoutScene';
import type { PlotDef } from './scene/layoutData';
import { ControlDock } from './components/ControlDock';
import { PlotCard } from './components/PlotCard';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<LayoutSceneAPI | null>(null);

  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [navMode, setNavMode] = useState<NavMode>('orbit');
  const [activePreset, setActivePreset] = useState('overview');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('midday');
  const [sunAzimuth, setSunAzimuth] = useState(138);
  const [sunElevation, setSunElevation] = useState(52);
  const [shadowStrength, setShadowStrength] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);
  const [showTraffic, setShowTraffic] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selectedPlot, setSelectedPlot] = useState<PlotDef | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const api = createLayoutScene(el, {
      onSelectPlot: (plot) => setSelectedPlot(plot),
      onNavModeChange: (mode) => setNavMode(mode),
      onLightingPresetSync: (az, elevation) => {
        setSunAzimuth(az);
        setSunElevation(elevation);
      },
      onContextLost: () => setContextLost(true),
      onReady: () => setReady(true),
    });

    apiRef.current = api;

    return () => {
      api.dispose();
      apiRef.current = null;
    };
  }, []);

  // Keyboard shortcut: H to toggle Cinema/Zen HUD hide, Escape to exit Walk Mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'Escape' && navMode === 'walk') {
        apiRef.current?.setNavMode('orbit');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navMode]);

  const handleChangeNavMode = useCallback((mode: NavMode) => {
    apiRef.current?.setNavMode(mode);
  }, []);

  const handleSelectPreset = useCallback((id: string) => {
    setActivePreset(id);
    apiRef.current?.goToPreset(id);
  }, []);

  const handleChangeLighting = useCallback((preset: LightingPreset) => {
    setLightingPreset(preset);
    apiRef.current?.setLighting(preset);
  }, []);

  const handleSunAzimuth = useCallback(
    (val: number) => {
      setSunAzimuth(val);
      apiRef.current?.setSunAngles(val, sunElevation);
    },
    [sunElevation]
  );

  const handleSunElevation = useCallback(
    (val: number) => {
      setSunElevation(val);
      apiRef.current?.setSunAngles(sunAzimuth, val);
    },
    [sunAzimuth]
  );

  const handleShadowStrength = useCallback((val: number) => {
    setShadowStrength(val);
    apiRef.current?.setShadowStrength(val);
  }, []);

  const handleToggleLabels = useCallback(() => {
    setShowLabels((prev) => {
      const next = !prev;
      apiRef.current?.setShowLabels(next);
      return next;
    });
  }, []);

  const handleToggleTraffic = useCallback(() => {
    setShowTraffic((prev) => {
      const next = !prev;
      apiRef.current?.setShowTraffic(next);
      return next;
    });
  }, []);

  const handleWalkToPlot = useCallback((plot: PlotDef) => {
    apiRef.current?.walkToPlot(plot);
  }, []);

  const handleClosePlot = useCallback(() => {
    setSelectedPlot(null);
    apiRef.current?.selectPlotById(null);
  }, []);

  // Touch / pointer directional pad helpers for First-Person walk mode
  const setMove = useCallback((dx: number, dz: number) => {
    apiRef.current?.setWalkInput(dx, dz);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#dce7ef]">
      {/* Isolated WebGL canvas container outside sibling React overlays */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal loading backdrop before first frame */}
      {!ready && !contextLost && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center text-[#141c24]"
          style={{ backgroundColor: '#dce7ef' }}
        >
          <p className="text-sm font-medium tracking-tight">Loading 3D Layout…</p>
        </div>
      )}

      {/* WebGL context lost graceful fallback */}
      {contextLost && (
        <div
          className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: '#dce7ef' }}
        >
          <img
            src="/assets/aistudio/image_cc84713c.png"
            alt="Verdant Enclave reference layout"
            className="max-w-xl w-full rounded-xl shadow-lg border border-black/10"
          />
          <p className="mt-4 text-sm font-medium text-[#1b242e]">
            3D graphics context was interrupted. Refresh the page to resume exploration.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Brand Header (no pill badges, no pulsating dots) */}
      <header className="fixed top-4 left-4 z-20 pointer-events-none">
        <div
          className="rounded-lg px-3.5 py-2 border border-white/15 shadow-lg"
          style={{ backgroundColor: 'rgba(18, 24, 22, 0.88)' }}
        >
          <h1 className="text-sm font-semibold tracking-tight text-white whitespace-nowrap">
            Verdant Enclave
          </h1>
          <p className="text-[11px] text-[#b4c2c9] whitespace-nowrap">
            Interactive 3D Land Layout
          </p>
        </div>
      </header>

      {/* Selected Plot Inspection Card */}
      {selectedPlot && (
        <PlotCard
          plot={selectedPlot}
          onWalkHere={handleWalkToPlot}
          onClose={handleClosePlot}
        />
      )}

      {/* Subtle First-Person Walk Mode HUD (crosshair + controls hint + touch pad) */}
      {navMode === 'walk' && (
        <>
          <div className="fixed inset-0 pointer-events-none z-10 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full border border-white/90 bg-black/30" />
          </div>

          <div
            className="fixed top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none rounded-lg px-3 py-1.5 border border-white/15 text-[11px] text-[#e2eaee] hidden sm:flex items-center gap-2 whitespace-nowrap shadow-lg"
            style={{ backgroundColor: 'rgba(18, 24, 22, 0.86)' }}
          >
            <span>Drag to look</span>
            <span className="text-white/30">·</span>
            <span>WASD / Arrows walk</span>
            <span className="text-white/30">·</span>
            <span>Shift sprint</span>
            <span className="text-white/30">·</span>
            <span>Q/E height</span>
          </div>

          {/* Compact Directional Pad for mouse-only or touch exploration */}
          <div className="fixed bottom-28 left-4 z-20 grid grid-cols-3 gap-1 sm:hidden">
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(0, 1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              aria-label="Walk forward"
              className="w-11 h-11 rounded-lg border border-white/15 text-white flex items-center justify-center active:bg-[#a3e635] active:text-black"
              style={{ backgroundColor: 'rgba(18, 24, 22, 0.85)' }}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(-1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              aria-label="Walk left"
              className="w-11 h-11 rounded-lg border border-white/15 text-white flex items-center justify-center active:bg-[#a3e635] active:text-black"
              style={{ backgroundColor: 'rgba(18, 24, 22, 0.85)' }}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(0, -1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              aria-label="Walk backward"
              className="w-11 h-11 rounded-lg border border-white/15 text-white flex items-center justify-center active:bg-[#a3e635] active:text-black"
              style={{ backgroundColor: 'rgba(18, 24, 22, 0.85)' }}
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              aria-label="Walk right"
              className="w-11 h-11 rounded-lg border border-white/15 text-white flex items-center justify-center active:bg-[#a3e635] active:text-black"
              style={{ backgroundColor: 'rgba(18, 24, 22, 0.85)' }}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        navMode={navMode}
        activePreset={activePreset}
        lightingPreset={lightingPreset}
        sunAzimuth={sunAzimuth}
        sunElevation={sunElevation}
        shadowStrength={shadowStrength}
        showLabels={showLabels}
        showTraffic={showTraffic}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onChangeNavMode={handleChangeNavMode}
        onSelectPreset={handleSelectPreset}
        onChangeLighting={handleChangeLighting}
        onChangeSunAzimuth={handleSunAzimuth}
        onChangeSunElevation={handleSunElevation}
        onChangeShadowStrength={handleShadowStrength}
        onToggleLabels={handleToggleLabels}
        onToggleTraffic={handleToggleTraffic}
      />
    </div>
  );
}

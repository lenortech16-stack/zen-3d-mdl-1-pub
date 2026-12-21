import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  SlidersHorizontal,
} from 'lucide-react';
import { CAMERA_PRESETS } from '../scene/layoutData';
import type { LightingPreset, NavMode } from '../scene/createLayoutScene';

interface ControlDockProps {
  navMode: NavMode;
  activePreset: string;
  lightingPreset: LightingPreset;
  sunAzimuth: number;
  sunElevation: number;
  shadowStrength: number;
  showLabels: boolean;
  showTraffic: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChangeNavMode: (mode: NavMode) => void;
  onSelectPreset: (id: string) => void;
  onChangeLighting: (preset: LightingPreset) => void;
  onChangeSunAzimuth: (val: number) => void;
  onChangeSunElevation: (val: number) => void;
  onChangeShadowStrength: (val: number) => void;
  onToggleLabels: () => void;
  onToggleTraffic: () => void;
}

type DockTab = 'views' | 'lighting' | 'layers';

const LIGHTING_ITEMS: Array<{ id: LightingPreset; label: string; icon: React.ReactNode }> = [
  { id: 'morning', label: 'Morning', icon: <Sunrise className="w-3.5 h-3.5" /> },
  { id: 'midday', label: 'Midday', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'golden', label: 'Golden', icon: <Sunset className="w-3.5 h-3.5" /> },
  { id: 'night', label: 'Night', icon: <Moon className="w-3.5 h-3.5" /> },
];

export function ControlDock({
  navMode,
  activePreset,
  lightingPreset,
  sunAzimuth,
  sunElevation,
  shadowStrength,
  showLabels,
  showTraffic,
  collapsed,
  onToggleCollapse,
  onChangeNavMode,
  onSelectPreset,
  onChangeLighting,
  onChangeSunAzimuth,
  onChangeSunElevation,
  onChangeShadowStrength,
  onToggleLabels,
  onToggleTraffic,
}: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('views');

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ maxWidth: 'min(940px, 95vw)', width: 'max-content' }}
    >
      {/* Collapse / Expand tab attached cleanly to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-medium text-[#e6edf2] border border-b-0 border-white/15 transition-colors hover:text-white cursor-pointer"
        style={{ backgroundColor: 'rgba(18, 24, 22, 0.9)' }}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">Hide</span>
          </>
        )}
      </button>

      {/* Main Dock Container (solid rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`pointer-events-auto rounded-xl border border-white/15 shadow-2xl text-[#ecf2f5] transition-all duration-200 overflow-hidden ${
          collapsed ? 'max-h-0 opacity-0 border-0 py-0 pointer-events-none' : 'opacity-100 px-3 py-2.5'
        }`}
        style={{ backgroundColor: 'rgba(18, 24, 22, 0.92)' }}
      >
        {/* Top compact row: Mode switch + Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Primary Navigation Mode Segmented Control */}
          <div
            className="flex items-center p-0.5 rounded-lg border border-white/10"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.06)' }}
          >
            <button
              type="button"
              onClick={() => onChangeNavMode('orbit')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                navMode === 'orbit'
                  ? 'bg-[#a3e635] text-[#111812]'
                  : 'text-[#c8d3da] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Orbit
            </button>
            <button
              type="button"
              onClick={() => onChangeNavMode('walk')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                navMode === 'walk'
                  ? 'bg-[#a3e635] text-[#111812]'
                  : 'text-[#c8d3da] hover:text-white'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              Walk Mode
            </button>
          </div>

          <div className="h-5 w-px bg-white/12 hidden sm:block" />

          {/* Secondary Dock Tabs */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('views')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'views'
                  ? 'bg-white/15 text-white'
                  : 'text-[#b5c2c9] hover:text-white hover:bg-white/8'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              Views
            </button>
            <button
              type="button"
              onClick={() => setTab('lighting')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'lighting'
                  ? 'bg-white/15 text-white'
                  : 'text-[#b5c2c9] hover:text-white hover:bg-white/8'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Lighting
            </button>
            <button
              type="button"
              onClick={() => setTab('layers')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'layers'
                  ? 'bg-white/15 text-white'
                  : 'text-[#b5c2c9] hover:text-white hover:bg-white/8'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Display
            </button>
          </div>
        </div>

        {/* Bottom Active Tab Content Strip */}
        <div className="mt-2.5 pt-2.5 border-t border-white/10">
          {tab === 'views' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    navMode === 'orbit' && activePreset === p.id
                      ? 'bg-white text-[#121814] border-white'
                      : 'bg-white/6 text-[#d2dce2] border-white/10 hover:bg-white/14 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {tab === 'lighting' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-1 shrink-0">
                {LIGHTING_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeLighting(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      lightingPreset === item.id
                        ? 'bg-white text-[#121814] border-white'
                        : 'bg-white/6 text-[#d2dce2] border-white/10 hover:bg-white/14 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 min-w-[280px] sm:min-w-[330px]">
                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-[#c2ced4]">
                    <span>Sun Angle</span>
                    <span className="font-mono-nums">{Math.round(sunAzimuth)}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={sunAzimuth}
                    onChange={(e) => onChangeSunAzimuth(Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-[#c2ced4]">
                    <span>Height</span>
                    <span className="font-mono-nums">{Math.round(sunElevation)}°</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={85}
                    step={1}
                    value={sunElevation}
                    onChange={(e) => onChangeSunElevation(Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-[#c2ced4]">
                    <span>Shadows</span>
                    <span className="font-mono-nums">{Math.round(shadowStrength * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={shadowStrength}
                    onChange={(e) => onChangeShadowStrength(Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'layers' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLabels}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    showLabels
                      ? 'bg-white text-[#121814] border-white'
                      : 'bg-white/6 text-[#d2dce2] border-white/10 hover:bg-white/14'
                  }`}
                >
                  {showLabels ? 'Plot Numbers: On' : 'Plot Numbers: Off'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTraffic}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    showTraffic
                      ? 'bg-white text-[#121814] border-white'
                      : 'bg-white/6 text-[#d2dce2] border-white/10 hover:bg-white/14'
                  }`}
                >
                  {showTraffic ? 'Traffic & People: On' : 'Traffic & People: Off'}
                </button>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#c2ced4] whitespace-nowrap">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#80b93e]" />
                  Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#b4b2e2]" />
                  Reserved
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#c83e37]" />
                  Sold (5)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

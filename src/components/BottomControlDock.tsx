import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  Smartphone,
  Type,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Box,
} from 'lucide-react';
import {
  AtmospherePreset,
  FontStylePreset,
  MemorySlot,
  TemplateConfig,
  TIMELINE_DURATIONS,
  WarmthTone,
} from '../types/template';
import { StageViewMode } from '../three/MemoryStageController';

export type DockTab = 'media' | 'text' | 'atmosphere' | 'export' | null;

interface BottomControlDockProps {
  config: TemplateConfig;
  currentTime: number;
  isPlaying: boolean;
  isMuted: boolean;
  viewMode: StageViewMode;
  isCollapsed: boolean;
  activeTab: DockTab;
  isExporting: boolean;
  exportError: string | null;
  lastExportUrl: string | null;
  onToggleCollapse: () => void;
  onSelectTab: (tab: DockTab) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  onToggleMute: () => void;
  onChangeViewMode: (mode: StageViewMode) => void;
  onUpdateConfig: (updater: (prev: TemplateConfig) => TemplateConfig) => void;
  onReplaceSlotMedia: (slotIndex: number, file: File) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onSaveTemplateJson: () => void;
  onImportTemplateJson: (file: File) => void;
  onResetDefault: () => void;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.min(TIMELINE_DURATIONS.TOTAL, sec));
  const m = Math.floor(clamped / 60);
  const s = Math.floor(clamped % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const BottomControlDock: React.FC<BottomControlDockProps> = ({
  config,
  currentTime,
  isPlaying,
  isMuted,
  viewMode,
  isCollapsed,
  activeTab,
  isExporting,
  exportError,
  lastExportUrl,
  onToggleCollapse,
  onSelectTab,
  onTogglePlay,
  onRestart,
  onSeek,
  onToggleMute,
  onChangeViewMode,
  onUpdateConfig,
  onReplaceSlotMedia,
  onStartExport,
  onCancelExport,
  onSaveTemplateJson,
  onImportTemplateJson,
  onResetDefault,
}) => {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const updateSlot = (index: number, patch: Partial<MemorySlot>) => {
    onUpdateConfig((prev) => ({
      ...prev,
      slots: prev.slots.map((s, idx) => (idx === index ? { ...s, ...patch } : s)),
    }));
  };

  return (
    <div
      className={`fixed bottom-4 left-1/2 z-30 w-[min(940px,95vw)] -translate-x-1/2 transition-transform duration-300 ease-out ${
        isCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Top-edge Collapsible Handle */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#e2b483]/22 bg-[#16120f] px-3.5 py-1 text-[11px] font-medium text-[#d7c4ae] transition-colors hover:text-[#faf4eb] focus-visible:ring-2 focus-visible:ring-[#e2b483] focus-visible:outline-none whitespace-nowrap shrink-0"
          title="Toggle Controls (H)"
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Surface (Solid dark surface — zero backdrop-filter over WebGL) */}
      <div className="overflow-hidden rounded-xl border border-[#e2b483]/20 bg-[#16120f]/96 shadow-[0_16px_48px_rgba(0,0,0,0.65)]">
        {/* Expandable Editor Drawer (only rendered when a tab is open) */}
        {activeTab && !isCollapsed && (
          <div className="warm-scroll max-h-[38vh] overflow-y-auto border-b border-[#e2b483]/14 p-4">
            {/* TAB 1: PHOTOS & VIDEO REPLACEMENT */}
            {activeTab === 'media' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#faf4eb]">
                      Memory Portraits & Video Slots
                    </h3>
                    <p className="text-xs text-[#b8a592]">
                      Replace any sample photo or video clip with your own loved ones.
                    </p>
                  </div>
                  <span className="text-xs text-[#d4a373]">
                    Supports JPG, PNG, WebP, MP4, WebM
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {config.slots.map((slot, idx) => (
                    <div
                      key={slot.id}
                      className="flex gap-3 rounded-lg border border-[#e2b483]/15 bg-[#1f1915] p-3"
                    >
                      {/* Thumbnail with zero-broken-image fallback */}
                      <div className="relative h-24 w-18 shrink-0 overflow-hidden rounded-md border border-[#e2b483]/18 bg-[#28201b]">
                        {slot.mediaType === 'video' ? (
                          <video
                            src={slot.mediaUrl}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : !failedImages[slot.id] ? (
                          <img
                            src={slot.mediaUrl}
                            alt={slot.label}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [slot.id]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#342820] to-[#1e1712] p-1 text-center">
                            <ImageIcon className="h-4 w-4 text-[#e2b483]/70" />
                            <span className="mt-1 text-[9px] text-[#cbb8a3]">
                              Slot {slot.slotNumber}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[#f5efe6]">
                            0{slot.slotNumber}.{' '}
                            {idx === 0
                              ? 'Intro / Remembered'
                              : idx === 1
                                ? 'Story 1 · Living'
                                : idx === 2
                                  ? 'Story 2 · Combined'
                                  : 'Story 3 · Legacy'}
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#e2b483]/35 bg-[#2a211b] px-2.5 py-1 text-[11px] font-medium text-[#f5efe6] transition-colors hover:bg-[#3a2d24] whitespace-nowrap shrink-0">
                            <Upload className="h-3 w-3 text-[#e2b483]" />
                            <span>Replace</span>
                            <input
                              type="file"
                              accept="image/*,video/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) onReplaceSlotMedia(idx, file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={slot.label}
                            onChange={(e) => updateSlot(idx, { label: e.target.value })}
                            placeholder="Label"
                            className="rounded border border-[#e2b483]/15 bg-[#15110e] px-2 py-1 text-xs text-[#f5efe6] focus:border-[#e2b483] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={slot.dateLabel}
                            onChange={(e) => updateSlot(idx, { dateLabel: e.target.value })}
                            placeholder="Dates / Year"
                            className="rounded border border-[#e2b483]/15 bg-[#15110e] px-2 py-1 text-xs text-[#f5efe6] focus:border-[#e2b483] focus:outline-none"
                          />
                        </div>

                        <input
                          type="text"
                          value={slot.caption}
                          onChange={(e) => updateSlot(idx, { caption: e.target.value })}
                          placeholder="Story caption"
                          className="rounded border border-[#e2b483]/15 bg-[#15110e] px-2 py-1 text-xs text-[#f5efe6] focus:border-[#e2b483] focus:outline-none"
                        />

                        <div className="flex items-center gap-1 pt-0.5">
                          <span className="text-[11px] text-[#9f8d7b]">Tone:</span>
                          {(['archival', 'natural', 'golden'] as WarmthTone[]).map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              onClick={() => updateSlot(idx, { warmthTone: tone })}
                              className={`rounded px-2 py-0.5 text-[10px] font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                                slot.warmthTone === tone
                                  ? 'bg-[#e2b483] text-[#17120e]'
                                  : 'bg-[#28201b] text-[#cbb8a3] hover:text-[#faf4eb]'
                              }`}
                            >
                              {tone}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: TEXT & CAPTIONS */}
            {activeTab === 'text' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#faf4eb]">
                      Title Card, Names, Dates & Personal Tribute
                    </h3>
                    <p className="text-xs text-[#b8a592]">
                      Appears automatically across the 10s Intro, 20s Story, and 30s Ending.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-[#221c17] p-1">
                    {(
                      [
                        { id: 'serif', label: 'Classic Serif' },
                        { id: 'editorial', label: 'Editorial Sans' },
                      ] as { id: FontStylePreset; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig((prev) => ({ ...prev, fontStyle: f.id }))
                        }
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          config.fontStyle === f.id
                            ? 'bg-[#e2b483] text-[#17120e]'
                            : 'text-[#cbb8a3] hover:text-[#faf4eb]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Intro Title Card (0–10s)
                    </span>
                    <input
                      type="text"
                      value={config.title}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, title: e.target.value }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Intro Subtitle
                    </span>
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, subtitle: e.target.value }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Loved Ones&apos; Names
                    </span>
                    <input
                      type="text"
                      value={config.names}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, names: e.target.value }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Dates / Years
                    </span>
                    <input
                      type="text"
                      value={config.dates}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({ ...prev, dates: e.target.value }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Ending Sequence Heading (30–60s)
                    </span>
                    <input
                      type="text"
                      value={config.endingHeading}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          endingHeading: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#cbb8a3]">
                      Closing Sign-Off
                    </span>
                    <input
                      type="text"
                      value={config.closingSignoff}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          closingSignoff: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-1.5 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#cbb8a3]">
                    Personal Ending Message (30–60s Tribute)
                  </span>
                  <textarea
                    rows={2}
                    value={config.personalMessage}
                    onChange={(e) =>
                      onUpdateConfig((prev) => ({
                        ...prev,
                        personalMessage: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#e2b483]/18 bg-[#1f1915] px-3 py-2 text-sm text-[#faf4eb] focus:border-[#e2b483] focus:outline-none"
                  />
                </label>
              </div>
            )}

            {/* TAB 3: ATMOSPHERE & AUDIO */}
            {activeTab === 'atmosphere' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#faf4eb]">
                    3D Lighting Atmosphere
                  </h3>
                  <p className="text-xs text-[#b8a592]">
                    Soft, realistic warmth calibrated to keep portraits clearly visible.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(
                      [
                        { id: 'golden_dusk', label: 'Golden Dusk' },
                        { id: 'candlelight', label: 'Warm Candlelight' },
                        { id: 'morning_mist', label: 'Soft Morning Mist' },
                      ] as { id: AtmospherePreset; label: string }[]
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig((prev) => ({ ...prev, atmosphere: preset.id }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          config.atmosphere === preset.id
                            ? 'border-[#e2b483] bg-[#e2b483] text-[#17120e]'
                            : 'border-[#e2b483]/20 bg-[#1f1915] text-[#e8d9c5] hover:border-[#e2b483]/45'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#faf4eb]">
                    Soft Felt Piano & Sound Transitions
                  </h3>
                  <label className="flex items-center justify-between gap-4">
                    <span className="text-xs text-[#cbb8a3]">
                      Background Music Volume ({Math.round(config.musicVolume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={config.musicVolume}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          musicVolume: parseFloat(e.target.value),
                        }))
                      }
                      className="warm-slider w-44"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-4">
                    <span className="text-xs text-[#cbb8a3]">
                      Soft Transition Chimes ({Math.round(config.sfxVolume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={config.sfxVolume}
                      onChange={(e) =>
                        onUpdateConfig((prev) => ({
                          ...prev,
                          sfxVolume: parseFloat(e.target.value),
                        }))
                      }
                      className="warm-slider w-44"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 4: EXPORT 1080P VIDEO & REUSABLE TEMPLATE */}
            {activeTab === 'export' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2.5 rounded-lg border border-[#e2b483]/16 bg-[#1f1915] p-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#faf4eb]">
                      Export 1080p Vertical Video
                    </h3>
                    <span className="font-tabular text-xs text-[#e2b483]">
                      1080×1920 · 9:16
                    </span>
                  </div>
                  <p className="text-xs text-[#b8a592]">
                    Records the complete 60-second sequence (10s Intro · 20s Story · 30s
                    Ending) with 3D camera motion, captions, and soft piano audio for
                    CapCut & TikTok.
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {!isExporting ? (
                      <button
                        type="button"
                        onClick={onStartExport}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#e2b483] px-4 py-2 text-xs font-semibold text-[#17120e] transition-colors hover:bg-[#ecc498] whitespace-nowrap shrink-0"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>Render 1080×1920 Video (60s)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onCancelExport}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#e2b483]/40 bg-[#2a211b] px-4 py-2 text-xs font-semibold text-[#faf4eb] hover:bg-[#3a2d24] whitespace-nowrap shrink-0"
                      >
                        <span>Cancel Render</span>
                      </button>
                    )}

                    {lastExportUrl && !isExporting && (
                      <a
                        href={lastExportUrl}
                        download="forever-light-9x16-1080p.webm"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2b483]/40 bg-[#2a211b] px-3.5 py-2 text-xs font-medium text-[#f5efe6] hover:bg-[#3a2d24] whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3.5 w-3.5 text-[#e2b483]" />
                        <span>Download Again</span>
                      </a>
                    )}
                  </div>
                  {exportError && (
                    <p className="text-xs text-rose-300">{exportError}</p>
                  )}
                </div>

                <div className="space-y-2.5 rounded-lg border border-[#e2b483]/16 bg-[#1f1915] p-3.5">
                  <h3 className="text-sm font-semibold text-[#faf4eb]">
                    Reusable CapCut-Style Template Preset
                  </h3>
                  <p className="text-xs text-[#b8a592]">
                    Save your layout, timings, text, and portraits as a portable template
                    file, or load a saved preset anytime.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onSaveTemplateJson}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2b483]/35 bg-[#2a211b] px-3 py-2 text-xs font-medium text-[#f5efe6] hover:bg-[#3a2d24] whitespace-nowrap shrink-0"
                    >
                      <Save className="h-3.5 w-3.5 text-[#e2b483]" />
                      <span>Save Template (.json)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2b483]/35 bg-[#2a211b] px-3 py-2 text-xs font-medium text-[#f5efe6] hover:bg-[#3a2d24] whitespace-nowrap shrink-0"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[#e2b483]" />
                      <span>Load Template</span>
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportTemplateJson(file);
                        e.target.value = '';
                      }}
                    />

                    <button
                      type="button"
                      onClick={onResetDefault}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-3 py-2 text-xs font-medium text-[#cbb8a3] hover:text-[#faf4eb] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Sample</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Always-Visible Compact Transport & Tab Strip */}
        <div className="flex flex-col gap-2 px-3.5 py-2.5">
          {/* Timeline Scrubber with 10s / 20s / 30s Sequence Markers */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isExporting}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e2b483] text-[#17120e] transition-colors hover:bg-[#ecc498] disabled:opacity-50"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onRestart}
              disabled={isExporting}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e2b483]/20 bg-[#221c17] text-[#e8d9c5] transition-colors hover:bg-[#2f261f] disabled:opacity-50"
              aria-label="Restart sequence"
              title="Restart (00:00)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <div className="relative flex flex-1 flex-col justify-center">
              <input
                type="range"
                min={0}
                max={TIMELINE_DURATIONS.TOTAL}
                step={0.05}
                value={currentTime}
                disabled={isExporting}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="warm-slider w-full"
                aria-label="Timeline Scrubber"
              />
              {/* Sequence section tick indicators (10s Intro | 20s Story | 30s Ending) */}
              <div className="mt-1 flex justify-between text-[10px] text-[#a99684]">
                <button
                  type="button"
                  onClick={() => onSeek(0)}
                  className="hover:text-[#e2b483] whitespace-nowrap"
                >
                  00:00 Intro (10s)
                </button>
                <button
                  type="button"
                  onClick={() => onSeek(10)}
                  className="hover:text-[#e2b483] whitespace-nowrap"
                >
                  00:10 Story (20s)
                </button>
                <button
                  type="button"
                  onClick={() => onSeek(30)}
                  className="hover:text-[#e2b483] whitespace-nowrap"
                >
                  00:30 Ending (30s)
                </button>
                <span className="font-tabular text-[#cbb8a3]">
                  {formatClock(currentTime)} / 01:00
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e2b483]/20 bg-[#221c17] text-[#e8d9c5] transition-colors hover:bg-[#2f261f]"
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              title={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#a99684]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#e2b483]" />
              )}
            </button>
          </div>

          {/* Bottom Row: View Switcher + 4 Focused Editor Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2b483]/12 pt-2">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 rounded-lg bg-[#221c17] p-0.5">
              <button
                type="button"
                onClick={() => onChangeViewMode('portrait_9_16')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'portrait_9_16'
                    ? 'bg-[#e2b483] text-[#17120e]'
                    : 'text-[#cbb8a3] hover:text-[#faf4eb]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>9:16 Stage</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('orbit_3d')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'orbit_3d'
                    ? 'bg-[#e2b483] text-[#17120e]'
                    : 'text-[#cbb8a3] hover:text-[#faf4eb]'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D Orbit</span>
              </button>
            </div>

            {/* Editor Section Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'media', label: 'Photos & Video', icon: ImageIcon },
                  { id: 'text', label: 'Text & Titles', icon: Type },
                  { id: 'atmosphere', label: 'Lighting & Music', icon: Music },
                  { id: 'export', label: 'Export 1080p', icon: Video },
                ] as { id: Exclude<DockTab, null>; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectTab(active ? null : id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#e2b483] bg-[#2e241d] text-[#faf4eb]'
                        : 'border-[#e2b483]/14 bg-[#1d1713] text-[#cbb8a3] hover:border-[#e2b483]/35 hover:text-[#faf4eb]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#e2b483]" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

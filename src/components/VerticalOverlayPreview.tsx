import React from 'react';
import {
  getActiveStorySlotIndex,
  getStageAtTime,
  TemplateConfig,
  TIMELINE_DURATIONS,
} from '../types/template';
import { StageViewMode } from '../three/MemoryStageController';

interface VerticalOverlayPreviewProps {
  config: TemplateConfig;
  currentTime: number;
  viewMode: StageViewMode;
  isExporting: boolean;
  exportProgress: number;
  exportSeconds: number;
  contextLost: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function formatTimecode(sec: number): string {
  const clamped = Math.max(0, Math.min(TIMELINE_DURATIONS.TOTAL, sec));
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VerticalOverlayPreview: React.FC<VerticalOverlayPreviewProps> = ({
  config,
  currentTime,
  viewMode,
  isExporting,
  exportProgress,
  exportSeconds,
  contextLost,
}) => {
  const stage = getStageAtTime(currentTime);
  const stageLabel =
    stage === 'intro'
      ? 'Introduction · 0–10s'
      : stage === 'story'
        ? 'Emotional Story · 10–30s'
        : 'Ending Tribute · 30–60s';

  const introBlack = 1 - smoothstep(0.0, 1.6, currentTime);
  const outroBlack = smoothstep(57.2, TIMELINE_DURATIONS.TOTAL, currentTime);
  const darknessOpacity = Math.max(introBlack, outroBlack);

  const displayClass =
    config.fontStyle === 'serif' ? 'font-display-serif' : 'font-editorial-sans';

  // Compute segment opacities matching canvasOverlayCompositor.ts
  const introTextOpacity =
    smoothstep(0.6, 2.2, currentTime) * (1 - smoothstep(8.6, 10.0, currentTime));

  const storySlotIdx = getActiveStorySlotIndex(currentTime);
  const activeSlot = config.slots[storySlotIdx] || config.slots[0];
  const segStart = storySlotIdx === 1 ? 10.0 : storySlotIdx === 2 ? 16.6 : 23.3;
  const segEnd = storySlotIdx === 1 ? 16.6 : storySlotIdx === 2 ? 23.3 : 30.0;
  const storyTextOpacity =
    smoothstep(segStart, segStart + 1.1, currentTime) *
    (1 - smoothstep(segEnd - 1.1, segEnd, currentTime));

  const endingTextOpacity =
    smoothstep(30.4, 32.4, currentTime) * (1 - smoothstep(56.5, 58.6, currentTime));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center select-none">
      {/* Minimal Top-Left Studio Header (Zero Pills, Zero Pulsing Dots) */}
      <div className="fixed top-4 left-5 z-20 flex flex-col gap-0.5">
        <div className="font-display-serif text-xl font-medium tracking-tight text-[#f5efe6]">
          Forever Light
        </div>
        <div className="flex items-center gap-2 text-xs text-[#cbb8a3]">
          <span className="font-tabular">{formatTimecode(currentTime)} / 01:00</span>
          <span aria-hidden="true">·</span>
          <span>{stageLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{viewMode === 'portrait_9_16' ? '9:16 Vertical' : '3D Studio Orbit'}</span>
        </div>
      </div>

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="pointer-events-auto z-30 rounded-lg border border-[#d4a373]/30 bg-[#181310]/95 px-6 py-4 text-center">
          <p className="text-sm font-medium text-[#f5efe6]">
            3D Graphics Context Temporarily Suspended
          </p>
          <p className="mt-1 text-xs text-[#cbb8a3]">
            Restoring your memory gallery automatically.
          </p>
        </div>
      )}

      {/* 9:16 Vertical Safe-Frame Stage */}
      {viewMode === 'portrait_9_16' && (
        <div
          className="relative flex items-center justify-center"
          style={{
            height: 'min(84vh, 920px)',
            aspectRatio: '9 / 16',
            maxWidth: '92vw',
          }}
        >
          {/* Subtle 9:16 crop frame hairline + corner brackets */}
          <div className="absolute inset-0 border border-[#e2b483]/22 shadow-[0_0_0_9999px_rgba(12,9,7,0.48)]">
            <span className="absolute -top-px -left-px h-4 w-4 border-t-2 border-l-2 border-[#e2b483]/75" />
            <span className="absolute -top-px -right-px h-4 w-4 border-t-2 border-r-2 border-[#e2b483]/75" />
            <span className="absolute -bottom-px -left-px h-4 w-4 border-b-2 border-l-2 border-[#e2b483]/75" />
            <span className="absolute -right-px -bottom-px h-4 w-4 border-r-2 border-b-2 border-[#e2b483]/75" />
          </div>

          {/* Measured Top & Bottom Contrast Scrims inside 9:16 Frame */}
          <div
            className="absolute inset-x-0 top-0 h-[28%]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(14,11,9,0.58), rgba(14,11,9,0))',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[44%]"
            style={{
              background:
                'linear-gradient(to top, rgba(12,9,7,0.84) 0%, rgba(14,11,9,0.42) 55%, rgba(14,11,9,0) 100%)',
            }}
          />

          {/* Stage 1: 10s Introduction Title Card */}
          {stage === 'intro' && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-between px-6 py-[11%] text-center"
              style={{ opacity: introTextOpacity }}
            >
              <div className="space-y-1.5">
                <p className="text-[10px] font-medium tracking-[0.22em] text-[#e2b483] uppercase">
                  {config.subtitle}
                </p>
                <h1
                  className={`${displayClass} text-balance text-[clamp(1.45rem,3.3vh,2.25rem)] leading-[1.12] font-medium text-[#faf4eb]`}
                >
                  {config.title}
                </h1>
              </div>

              <div className="space-y-1">
                <p
                  className={`${displayClass} text-[clamp(1.1rem,2.3vh,1.5rem)] font-medium text-[#f5e8d6]`}
                >
                  {config.names}
                </p>
                <p className="text-[11px] tracking-wide text-[#e8ceae]/90">
                  {config.dates}
                </p>
              </div>
            </div>
          )}

          {/* Stage 2: 20s Emotional Story Captions */}
          {stage === 'story' && (
            <div
              className="absolute inset-x-0 bottom-[10%] flex flex-col items-center px-6 text-center"
              style={{ opacity: storyTextOpacity }}
            >
              <p className="text-[10px] font-medium tracking-[0.14em] text-[#e2b483] uppercase">
                {activeSlot.label} · {activeSlot.dateLabel}
              </p>
              <p
                className={`${displayClass} mt-1.5 max-w-[90%] text-[clamp(1rem,2.1vh,1.35rem)] leading-snug text-[#faf4eb]`}
              >
                {activeSlot.caption}
              </p>
            </div>
          )}

          {/* Stage 3: 30s Ending Tribute Sequence */}
          {stage === 'ending' && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-between px-6 py-[10.5%] text-center"
              style={{ opacity: endingTextOpacity }}
            >
              <div className="space-y-1">
                <p className="text-[10px] font-medium tracking-[0.18em] text-[#e2b483] uppercase">
                  {config.dates}
                </p>
                <h2
                  className={`${displayClass} text-balance text-[clamp(1.3rem,2.9vh,1.95rem)] leading-[1.15] font-medium text-[#faf4eb]`}
                >
                  {config.endingHeading}
                </h2>
              </div>

              <div className="space-y-2.5 pb-1">
                <p
                  className={`${displayClass} mx-auto max-w-[92%] text-[clamp(0.95rem,1.95vh,1.25rem)] leading-relaxed text-[#f6eee2]`}
                >
                  {config.personalMessage}
                </p>
                <p className="text-[11px] font-medium tracking-wide text-[#e2b483]">
                  — {config.closingSignoff}
                </p>
              </div>
            </div>
          )}

          {/* Global Fade-In / Fade-Out Darkness */}
          {darknessOpacity > 0.005 && (
            <div
              className="absolute inset-0 bg-[#0e0b09]"
              style={{ opacity: darknessOpacity }}
            />
          )}

          {/* Video Export Live Render Overlay */}
          {isExporting && (
            <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#120f0d]/85 px-6 text-center">
              <p className="font-display-serif text-2xl text-[#faf4eb]">
                Rendering 1080×1920 Video
              </p>
              <p className="mt-1 text-xs text-[#cbb8a3]">
                Capturing 3D depth, captions, and soft piano audio
              </p>
              <div className="mt-4 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-[#2c241e]">
                <div
                  className="h-full bg-[#e2b483] transition-[width] duration-150"
                  style={{ width: `${Math.round(exportProgress * 100)}%` }}
                />
              </div>
              <p className="font-tabular mt-2 text-xs text-[#e2b483]">
                {formatTimecode(exportSeconds)} / 01:00 ({Math.round(exportProgress * 100)}%)
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

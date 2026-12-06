import {
  getActiveStorySlotIndex,
  getStageAtTime,
  TemplateConfig,
  TIMELINE_DURATIONS,
} from '../types/template';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws the exact 9:16 cinematic typography, captions, personal message,
 * and smooth warm fade scrims onto an export 2D canvas (1080x1920).
 */
export function drawMemoryOverlayToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  config: TemplateConfig,
): void {
  const stage = getStageAtTime(time);
  const displayFont =
    config.fontStyle === 'serif'
      ? '"Cormorant Garamond", Georgia, serif'
      : '"Plus Jakarta Sans", system-ui, sans-serif';
  const bodyFont = '"Plus Jakarta Sans", system-ui, sans-serif';

  // Global warm intro fade-in (0..1.6s) and closing fade-out (57.2..60.0s)
  const introBlackAlpha = 1 - smoothstep(0.0, 1.6, time);
  const outroBlackAlpha = smoothstep(57.2, TIMELINE_DURATIONS.TOTAL, time);

  // Bottom warm vignette scrim for crisp caption legibility
  const bottomScrim = ctx.createLinearGradient(0, height * 0.56, 0, height);
  bottomScrim.addColorStop(0, 'rgba(14, 11, 9, 0)');
  bottomScrim.addColorStop(0.55, 'rgba(14, 11, 9, 0.42)');
  bottomScrim.addColorStop(1, 'rgba(12, 9, 7, 0.84)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height * 0.56, width, height * 0.44);

  // Subtle top scrim during intro/ending
  const topScrim = ctx.createLinearGradient(0, 0, 0, height * 0.28);
  topScrim.addColorStop(0, 'rgba(14, 11, 9, 0.58)');
  topScrim.addColorStop(1, 'rgba(14, 11, 9, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, height * 0.28);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (stage === 'intro') {
    const fadeIn = smoothstep(0.6, 2.2, time);
    const fadeOut = 1 - smoothstep(8.6, 10.0, time);
    const alpha = fadeIn * fadeOut;

    ctx.globalAlpha = alpha;
    // Top title card block
    ctx.fillStyle = 'rgba(226, 180, 131, 0.92)';
    ctx.font = `500 ${Math.round(width * 0.026)}px ${bodyFont}`;
    ctx.fillText(config.subtitle.toUpperCase(), width / 2, height * 0.12);

    ctx.fillStyle = '#faf4eb';
    ctx.font = `500 ${Math.round(width * 0.074)}px ${displayFont}`;
    const titleLines = wrapLines(ctx, config.title, width * 0.82);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, height * 0.175 + idx * width * 0.085);
    });

    // Bottom names & dates block
    ctx.fillStyle = '#f5e8d6';
    ctx.font = `500 ${Math.round(width * 0.048)}px ${displayFont}`;
    ctx.fillText(config.names, width / 2, height * 0.82);

    ctx.fillStyle = 'rgba(232, 206, 174, 0.88)';
    ctx.font = `400 ${Math.round(width * 0.028)}px ${bodyFont}`;
    ctx.fillText(config.dates, width / 2, height * 0.865);
  } else if (stage === 'story') {
    const slotIdx = getActiveStorySlotIndex(time);
    const slot = config.slots[slotIdx] || config.slots[0];

    // Segment local fade
    const segStart = slotIdx === 1 ? 10.0 : slotIdx === 2 ? 16.6 : 23.3;
    const segEnd = slotIdx === 1 ? 16.6 : slotIdx === 2 ? 23.3 : 30.0;
    const alpha =
      smoothstep(segStart, segStart + 1.1, time) *
      (1 - smoothstep(segEnd - 1.1, segEnd, time));

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(226, 180, 131, 0.92)';
    ctx.font = `500 ${Math.round(width * 0.024)}px ${bodyFont}`;
    ctx.fillText(
      `${slot.label}  ·  ${slot.dateLabel}`,
      width / 2,
      height * 0.775,
    );

    ctx.fillStyle = '#faf4eb';
    ctx.font = `400 ${Math.round(width * 0.044)}px ${displayFont}`;
    const captionLines = wrapLines(ctx, slot.caption, width * 0.8);
    captionLines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, width / 2, height * 0.825 + idx * width * 0.056);
    });
  } else {
    // 30-second Ending Sequence (30..60s)
    const alpha =
      smoothstep(30.4, 32.4, time) * (1 - smoothstep(56.5, 58.6, time));
    ctx.globalAlpha = alpha;

    // Gentle header at top
    ctx.fillStyle = 'rgba(226, 180, 131, 0.9)';
    ctx.font = `500 ${Math.round(width * 0.025)}px ${bodyFont}`;
    ctx.fillText(config.dates, width / 2, height * 0.115);

    ctx.fillStyle = '#faf4eb';
    ctx.font = `500 ${Math.round(width * 0.064)}px ${displayFont}`;
    const headingLines = wrapLines(ctx, config.endingHeading, width * 0.82);
    headingLines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, height * 0.165 + idx * width * 0.072);
    });

    // Personal tribute letter in lower warm band
    ctx.fillStyle = '#f6eee2';
    ctx.font = `400 ${Math.round(width * 0.04)}px ${displayFont}`;
    const msgLines = wrapLines(ctx, config.personalMessage, width * 0.8);
    const startY = height * 0.725;
    msgLines.slice(0, 5).forEach((line, idx) => {
      ctx.fillText(line, width / 2, startY + idx * width * 0.052);
    });

    ctx.fillStyle = 'rgba(226, 180, 131, 0.92)';
    ctx.font = `500 ${Math.round(width * 0.026)}px ${bodyFont}`;
    ctx.fillText(
      `— ${config.closingSignoff}`,
      width / 2,
      startY + Math.min(msgLines.length, 5) * width * 0.052 + width * 0.045,
    );
  }

  ctx.restore();

  // Warm darkness fade-in / fade-out
  const fadeAlpha = Math.max(introBlackAlpha, outroBlackAlpha);
  if (fadeAlpha > 0.005) {
    ctx.fillStyle = `rgba(14, 11, 9, ${fadeAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
}

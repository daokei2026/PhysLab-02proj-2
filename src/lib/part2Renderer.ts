/**
 * Part 2 Blueprint Circuit + Minimal Orange-Yellow Tool Tray Renderer (1080 x 1920)
 * Storyboard (12.5s default, transitionDurationSec = 2.5s, centerHoldDurationSec = 1.5s):
 * - 0.0s – D (transitionDurationSec): Starts on exact Part 1 ending frame, then 3-step transition:
 *                (1) 0% – 40% of D: cream paper background & bottom formula ("Pe = ? · ?") fade out to blueprint blue grid (title cross-fades); sketch stays 100% visible
 *                (2) 40% – 74% of D: hand-drawn sketch circuit fades out cleanly on the blueprint blue grid
 *                (3) 68% – 100% of D: new flat Part 2 circuit diagram fades in at the exact same centered position
 * - D – D+H (centerHoldDurationSec): Centered new circuit diagram holds briefly on the blueprint grid before moving.
 * - D+H – D+H+0.75s: Circuit diagram shrinks and slides left to the old 0.5s position as the orange-yellow tray enters on the right.
 * - D+H+0.75s onward: Continues the original Part 2 animation from old t=0.5s onward (old 0.0s–0.5s deleted):
 *   - 1.75s – 2.45s (old 0.50s – 1.20s): Hold left circuit + right tray
 *   - 2.45s – 3.60s (old 1.20s – 2.35s): Ammeter (A) flies out of circuit into top of orange-yellow tray
 *   - 3.60s – 4.00s (old 2.35s – 2.75s): Brief hold with ammeter seated at top of tray
 *   - 4.00s – 4.90s (old 2.75s – 3.65s): Ammeter slides smoothly upward out of the tray and disappears
 *   - 4.90s – 5.55s (old 3.65s – 4.30s): Voltmeter (V) appears from bottom of tray and slides to the top
 *   - 5.10s – 5.75s (old 3.85s – 4.50s): Fixed resistor appears from bottom of tray and slides beneath voltmeter
 *   - 5.75s – 9.50s (old 4.50s – 8.25s): Hold final layout
 */

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type BakedBoilFrames,
  type TitleConfig,
  drawTitleOverlay,
} from './hatchedBoilText';
import { TOTAL_DURATION as PART1_TOTAL_DURATION, drawFormulaStoryboard } from './formulaOverlay';

import part2DiagramDataUrl from '../assets/part2/circuit-diagram.png?inline';
import part2AmmeterDataUrl from '../assets/part2/ammeter-clean.png?inline';
import part2VoltmeterDataUrl from '../assets/part2/voltmeter-clean.png?inline';
import part2ResistorDataUrl from '../assets/part2/resistor-plane.png?inline';

export const PART2_DIAGRAM_URL = part2DiagramDataUrl;
export const PART2_AMMETER_URL = part2AmmeterDataUrl;
export const PART2_VOLTMETER_URL = part2VoltmeterDataUrl;
export const PART2_RESISTOR_URL = part2ResistorDataUrl;
export const PART2_LAST_FRAME_URL = '/assets/aistudio/circuit-last-frame.png';
export const PART2_SKETCH_CUTOUT_URL = '/assets/aistudio/sketch-circuit-cutout.png?v=2';
export const PART2_VOICEOVER_URL = '/assets/aistudio/part2-voiceover-clean.wav';

// Transition timeline anchor ratios (multiplied by part2Config.transitionDurationSec)
export const PART2_DEFAULT_TRANSITION_SEC = 2.5;
export const PART2_DEFAULT_CENTER_HOLD_SEC = 1.5;
export const PART2_BG_FADE_RATIO = 0.4; // 0% -> 40%: paper + bottom formula + title palette vanish into blue grid
export const PART2_SKETCH_OUT_START_RATIO = 0.4; // 40% -> 74%: sketch circuit cutout fades out on blue grid
export const PART2_SKETCH_OUT_END_RATIO = 0.74;
export const PART2_DIAGRAM_IN_START_RATIO = 0.68; // 68% -> 100%: new circuit diagram fades in at same position
export const PART2_MOVE_DURATION = 0.75; // Centered diagram shrinks & moves left to old 0.5s spot
export const PART2_OLD_RESUME_TIME = 0.5; // Resume original animation from old t=0.5s (0..0.5s removed)

export interface Part2Assets {
  diagram: HTMLImageElement | null;
  ammeter: HTMLImageElement | null;
  voltmeter: HTMLImageElement | null;
  resistor: HTMLImageElement | null;
  lastFrame: HTMLImageElement | null;
  sketchCutout: HTMLImageElement | null;
}

export type DiagramBackingMode = 'paper-card' | 'transparent-glow';
export type Part2TitleColorMode = 'ice-white' | 'match-part1';

export interface Part2Config {
  durationSec: number;
  transitionDurationSec: number; // duration of the 3-step intro transition (default 2.5s)
  centerHoldDurationSec: number; // hold centered new circuit diagram before shrinking left (default 1.5s)
  diagramScale: number; // default ~0.63 so left circuit + right tool tray fit harmoniously
  diagramYOffset: number;
  backingMode: DiagramBackingMode;
  titleColorMode: Part2TitleColorMode;
  animateEntrance: boolean;
}

export const DEFAULT_PART2_CONFIG: Part2Config = {
  durationSec: 15.5,
  transitionDurationSec: PART2_DEFAULT_TRANSITION_SEC,
  centerHoldDurationSec: PART2_DEFAULT_CENTER_HOLD_SEC,
  diagramScale: 0.63,
  diagramYOffset: 890,
  backingMode: 'transparent-glow',
  titleColorMode: 'ice-white',
  animateEntrance: true,
};

export interface Part2Cue {
  time: number;
  label: string;
}

export function getPart2Cues(config: Part2Config): Part2Cue[] {
  if (!config.animateEntrance) {
    return [
      { time: 0.0, label: '0s 工具区就位' },
      { time: 1.2, label: '0.7s 电流表飞入' },
      { time: 2.6, label: '2.25s 电流表滑出' },
      { time: 3.45, label: '3.15s 电压表滑入' },
      { time: 3.85, label: '3.35s 电阻滑入' },
      { time: 4.5, label: '4.0s 最终定格' },
    ];
  }
  const D = Math.max(0.5, config.transitionDurationSec);
  const H = Math.max(0, config.centerHoldDurationSec ?? 0);
  const moveStart = D + H;
  const moveEnd = moveStart + PART2_MOVE_DURATION;
  const shift = moveEnd - PART2_OLD_RESUME_TIME;
  const r = (v: number) => Math.round(v * 100) / 100;
  return [
    { time: 0.0, label: '0s 第1段结尾' },
    { time: r(D * PART2_BG_FADE_RATIO + 0.04), label: `${(D * PART2_BG_FADE_RATIO).toFixed(1)}s 蓝格显露` },
    { time: r(D * 0.58), label: `${(D * 0.58).toFixed(1)}s 草稿淡出` },
    {
      time: r(H > 0 ? D + H * 0.5 : D * 0.88),
      label: H > 0 ? `${D.toFixed(1)}s 居中停留` : `${(D * 0.88).toFixed(1)}s 电路淡入`,
    },
    { time: r(moveStart + 0.25), label: `${moveStart.toFixed(1)}s 左移缩小` },
    { time: r(moveEnd), label: `${moveEnd.toFixed(1)}s 工具区就位` },
    { time: r(shift + 1.7), label: `${(shift + 1.2).toFixed(1)}s 电流表飞入` },
    { time: r(shift + 4.95), label: `${(shift + 4.5).toFixed(1)}s 红框高亮` },
  ];
}

export const PART2_CUES: Part2Cue[] = getPart2Cues(DEFAULT_PART2_CONFIG);

// Measured exact pixel bounds of V & A meters inside 408 x 495 circuit PNG
const SRC_W = 408;
const SRC_H = 495;
const AMMETER_SRC = { x: 249, y: 197, w: 116, h: 109 };
const VOLTMETER_SRC = { x: 65, y: 195, w: 111, h: 110 };

// Right-side rounded box geometry (0.9x size, anchored to bottom=1218 and right=1044)
const TRAY = {
  left: 788,
  right: 1044,
  top: 509,
  bottom: 1218,
  radius: 23,
  padX: 14,
  padTop: 20,
  padBottom: 20,
};

const TRAY_ITEM_SCALE = 0.8;

// Reusable offscreen canvas for cleanly punching out the ammeter and merging the red wire
let maskedDiagramCanvas: HTMLCanvasElement | null = null;
let lastMaskedDiagramImg: HTMLImageElement | null = null;
let lastMaskedMergeKey = -1;

// Exact measured wire geometry & colors in 408 x 495 source diagram space
const RIGHT_RED_WIRE = { r: 204, g: 0, b: 0 }; // #CC0000
const LEFT_WIRE_START = { x: 246.5, y: 274.0 };
const RIGHT_WIRE_START = { x: 367.5, y: 275.36 };
const WIRE_STROKE_W = 6.25;
const WIRE_MID = {
  x: (LEFT_WIRE_START.x + RIGHT_WIRE_START.x) / 2,
  y: (LEFT_WIRE_START.y + RIGHT_WIRE_START.y) / 2,
};

function getMaskedDiagram(diagram: HTMLImageElement, wireMergeP = 0): HTMLCanvasElement {
  const clampedP = clamp01(wireMergeP);
  const mergeKey = Math.round(clampedP * 200);
  if (
    maskedDiagramCanvas &&
    lastMaskedDiagramImg === diagram &&
    lastMaskedMergeKey === mergeKey
  ) {
    return maskedDiagramCanvas;
  }

  if (!maskedDiagramCanvas) {
    maskedDiagramCanvas = document.createElement('canvas');
    maskedDiagramCanvas.width = SRC_W;
    maskedDiagramCanvas.height = SRC_H;
  }
  const mctx = maskedDiagramCanvas.getContext('2d', { willReadFrequently: true });
  if (!mctx) return maskedDiagramCanvas;

  lastMaskedDiagramImg = diagram;
  lastMaskedMergeKey = mergeKey;

  mctx.clearRect(0, 0, SRC_W, SRC_H);
  mctx.globalCompositeOperation = 'source-over';
  mctx.drawImage(diagram, 0, 0, SRC_W, SRC_H);

  // Cleanly erase only the ammeter body so the blueprint grid shows right through with zero dashed box or patch
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  roundRectPath(
    mctx,
    AMMETER_SRC.x - 1,
    AMMETER_SRC.y - 1,
    AMMETER_SRC.w + 2,
    AMMETER_SRC.h + 2,
    8,
  );
  mctx.fill();
  mctx.globalCompositeOperation = 'source-over';

  if (clampedP > 0.001) {
    // 1. Recolor the exact original dark wire from ammeter (-) down to the rheostat (x:226..249, y:269..373)
    //    smoothly toward the exact right-side red wire color (#CC0000), keeping pixel-exact silhouette & AA.
    const rx = 226;
    const ry = 269;
    const rw = 24;
    const rh = 105;
    const imgData = mctx.getImageData(rx, ry, rw, rh);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a <= 20) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r < 95 && g < 35 && b < 35) {
        data[i] = Math.round(r + (RIGHT_RED_WIRE.r - r) * clampedP);
        data[i + 1] = Math.round(g + (RIGHT_RED_WIRE.g - g) * clampedP);
        data[i + 2] = Math.round(b + (RIGHT_RED_WIRE.b - b) * clampedP);
      }
    }
    mctx.putImageData(imgData, rx, ry);

    // 2. Extend both ammeter wire ends smoothly inward to connect into ONE continuous red wire
    mctx.save();
    mctx.lineWidth = WIRE_STROKE_W;
    mctx.lineCap = 'butt';
    if (clampedP >= 0.995) {
      mctx.strokeStyle = `rgb(${RIGHT_RED_WIRE.r}, ${RIGHT_RED_WIRE.g}, ${RIGHT_RED_WIRE.b})`;
      mctx.beginPath();
      mctx.moveTo(LEFT_WIRE_START.x, LEFT_WIRE_START.y);
      mctx.lineTo(RIGHT_WIRE_START.x, RIGHT_WIRE_START.y);
      mctx.stroke();
    } else {
      const leftR = Math.round(51 + (RIGHT_RED_WIRE.r - 51) * clampedP);
      mctx.strokeStyle = `rgb(${leftR}, 0, 0)`;
      mctx.beginPath();
      mctx.moveTo(LEFT_WIRE_START.x, LEFT_WIRE_START.y);
      mctx.lineTo(
        LEFT_WIRE_START.x + (WIRE_MID.x - LEFT_WIRE_START.x) * clampedP,
        LEFT_WIRE_START.y + (WIRE_MID.y - LEFT_WIRE_START.y) * clampedP,
      );
      mctx.stroke();

      mctx.strokeStyle = `rgb(${RIGHT_RED_WIRE.r}, ${RIGHT_RED_WIRE.g}, ${RIGHT_RED_WIRE.b})`;
      mctx.beginPath();
      mctx.moveTo(RIGHT_WIRE_START.x, RIGHT_WIRE_START.y);
      mctx.lineTo(
        RIGHT_WIRE_START.x + (WIRE_MID.x - RIGHT_WIRE_START.x) * clampedP,
        RIGHT_WIRE_START.y + (WIRE_MID.y - RIGHT_WIRE_START.y) * clampedP,
      );
      mctx.stroke();
    }
    mctx.restore();
  }

  return maskedDiagramCanvas;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Draws the exact measured blueprint grid paper background from the reference video */
export function drawFullBlueprintBackground(ctx: CanvasRenderingContext2D): void {
  const grad = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.4,
    80,
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.46,
    CANVAS_HEIGHT * 0.68,
  );
  grad.addColorStop(0, '#1E49A6');
  grad.addColorStop(0.55, '#194093');
  grad.addColorStop(0.85, '#122F73');
  grad.addColorStop(1, '#0F2761');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.save();
  ctx.strokeStyle = 'rgba(176, 208, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= CANVAS_WIDTH; x += 48) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 48) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(CANVAS_WIDTH, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(176, 208, 255, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 192; x < CANVAS_WIDTH; x += 192) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
  }
  for (let y = 192; y < CANVAS_HEIGHT; y += 192) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(CANVAS_WIDTH, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Flat golden-yellow rounded box fill with soft dark navy shadow */
function drawYellowCardFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(4, 16, 48, 0.48)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = '#F9C108';
  ctx.fill();
  ctx.restore();
}

/** Bright pale cream-yellow rim border with crisp outer highlight edge */
function drawYellowCardBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(246, 223, 129, 0.45)';
  ctx.shadowBlur = 6;
  roundRectPath(ctx, x + 2.5, y + 2.5, w - 5, h - 5, radius - 2);
  ctx.strokeStyle = '#F6DF81';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.strokeStyle = 'rgba(255, 245, 190, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/** Golden-yellow rounded box fill matching the 伏阻法 badge style */
function drawSimpleTrayFill(ctx: CanvasRenderingContext2D): {
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  centerX: number;
} {
  const tw = TRAY.right - TRAY.left;
  const th = TRAY.bottom - TRAY.top;
  const innerX = TRAY.left + TRAY.padX;
  const innerY = TRAY.top + 8;
  const innerW = tw - TRAY.padX * 2;
  const innerH = th - 16;
  const centerX = TRAY.left + tw / 2;

  drawYellowCardFill(ctx, TRAY.left, TRAY.top, tw, th, TRAY.radius);

  return { innerX, innerY, innerW, innerH, centerX };
}

/** Pale cream-yellow rim border matching the 伏阻法 badge, drawn over clipped items */
function drawSimpleTrayBorder(ctx: CanvasRenderingContext2D): void {
  const tw = TRAY.right - TRAY.left;
  const th = TRAY.bottom - TRAY.top;
  drawYellowCardBorder(ctx, TRAY.left, TRAY.top, tw, th, TRAY.radius);
}

/**
 * Yellow rounded label box above the tool tray, matching its exact width (256px)
 * and sharing the same golden-yellow fill, cream-yellow rim border, and navy shadow.
 * Displays black "伏阻法" in ZCOOL KuaiLe font.
 */
function drawMethodBadge(ctx: CanvasRenderingContext2D, progress: number): void {
  const p = clamp01(progress);
  if (p <= 0.001) return;

  const w = TRAY.right - TRAY.left; // exact same width as tool tray (256px)
  const h = 80; // matches reference badge aspect ratio (~3.2:1)
  const x = TRAY.left;
  const gapAboveTray = 24;
  const y = TRAY.top - gapAboveTray - h; // top = 405, bottom = 485
  const cx = x + w / 2;
  const cy = y + h / 2;
  const radius = 22;

  const alpha = clamp01(p * 2.4);
  const scale = 0.86 + 0.14 * easeOutBack(p);
  const offsetY = (1 - easeOutCubic(p)) * 18;

  ctx.save();
  try {
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy + offsetY);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    drawYellowCardFill(ctx, x, y, w, h, radius);
    drawYellowCardBorder(ctx, x, y, w, h, radius);

    // Crisp black "伏阻法" centered in ZCOOL KuaiLe font
    ctx.font = '400 56px "ZCOOL KuaiLe", "Noto Sans SC", cursive, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#111111';
    ctx.fillText('伏阻法', cx, cy + 2);
  } finally {
    ctx.restore();
  }
}

/**
 * Red rounded rectangle callout frame drawn around a target component
 * (circuit voltmeter, tool-tray voltmeter, and tool-tray fixed resistor).
 */
function drawRedHighlightBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  progress: number,
): void {
  const p = clamp01(progress);
  if (p <= 0.001) return;

  const alpha = clamp01(p * 2.2);
  const scale = 0.92 + 0.08 * easeOutBack(p);
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  try {
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    ctx.shadowColor = 'rgba(224, 32, 32, 0.32)';
    ctx.shadowBlur = 10;
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = '#E02020';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Subtle crisp inner highlight so the red stroke reads cleanly on yellow & blue
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = 'rgba(255, 110, 110, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } finally {
    ctx.restore();
  }
}

/**
 * Masks out the tiny underlined serif A / V inside the white meter dial and draws
 * a crisp bold Arial letter at ~2x height for clear legibility.
 */
function drawBoldArialMeterGlyph(
  ctx: CanvasRenderingContext2D,
  meterX: number,
  meterY: number,
  meterW: number,
  meterH: number,
  kind: 'A' | 'V',
): void {
  const sx = meterW / (kind === 'A' ? AMMETER_SRC.w : VOLTMETER_SRC.w);
  const sy = meterH / (kind === 'A' ? AMMETER_SRC.h : VOLTMETER_SRC.h);

  ctx.save();
  if (kind === 'A') {
    // Original A + underline sits inside x=[51..64], y=[43..57] of 116x109; dial bg = #F5F5FD
    ctx.fillStyle = '#F5F5FD';
    ctx.fillRect(meterX + 47 * sx, meterY + 40 * sy, 23 * sx, 20 * sy);

    ctx.fillStyle = '#111111';
    ctx.font = `700 ${Math.round(32 * sy)}px Arial, "Helvetica Neue", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', meterX + 58 * sx, meterY + 51 * sy);
  } else {
    // Original V + underline sits inside x=[50..60], y=[48..59] of 111x110; dial bg = #F1F4FB
    ctx.fillStyle = '#F1F4FB';
    ctx.fillRect(meterX + 46 * sx, meterY + 45 * sy, 20 * sx, 17 * sy);

    ctx.fillStyle = '#111111';
    ctx.font = `700 ${Math.round(31 * sy)}px Arial, "Helvetica Neue", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('V', meterX + 55.5 * sx, meterY + 53 * sy);
  }
  ctx.restore();
}

function isImageReady(img: HTMLImageElement | null | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

/** Draws a crisp meter sprite with enlarged bold Arial V/A dial letter */
function drawMeterSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  w: number,
  h: number,
  kind: 'A' | 'V',
): void {
  if (!isImageReady(img) || !(w > 0) || !(h > 0)) return;
  ctx.save();
  try {
    ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(12, 16, 28, 0.25)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.clip();
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    drawBoldArialMeterGlyph(ctx, -w / 2, -h / 2, w, h, kind);
  } finally {
    ctx.restore();
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Draw the crisp Part 2 circuit diagram + bold Arial V/A dial glyphs at a given center and width */
function drawCircuitDiagram(
  ctx: CanvasRenderingContext2D,
  diagram: HTMLImageElement,
  centerX: number,
  centerY: number,
  drawW: number,
  backingMode: DiagramBackingMode,
  alpha: number,
  ammeterGone: boolean,
  wireMergeP = 0,
): void {
  if (!isImageReady(diagram) || alpha <= 0.001 || !(drawW > 0)) return;
  const drawH = drawW * (SRC_H / SRC_W);
  const scaleFactor = drawW / SRC_W;
  const diagLeft = centerX - drawW / 2;
  const diagTop = centerY - drawH / 2;

  const ammLeft = diagLeft + AMMETER_SRC.x * scaleFactor;
  const ammTop = diagTop + AMMETER_SRC.y * scaleFactor;
  const ammW = AMMETER_SRC.w * scaleFactor;
  const ammH = AMMETER_SRC.h * scaleFactor;

  const voltLeft = diagLeft + VOLTMETER_SRC.x * scaleFactor;
  const voltTop = diagTop + VOLTMETER_SRC.y * scaleFactor;
  const voltW = VOLTMETER_SRC.w * scaleFactor;
  const voltH = VOLTMETER_SRC.h * scaleFactor;

  const diagramSource: CanvasImageSource = ammeterGone
    ? getMaskedDiagram(diagram, wireMergeP)
    : diagram;

  ctx.save();
  try {
    ctx.globalAlpha = alpha;
    if (backingMode === 'paper-card') {
      const pad = 28 * (drawW / 680);
      ctx.save();
      try {
        ctx.shadowColor = 'rgba(5, 16, 48, 0.36)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 12;
        roundRectPath(
          ctx,
          diagLeft - pad,
          diagTop - pad,
          drawW + pad * 2,
          drawH + pad * 2,
          24,
        );
        ctx.fillStyle = '#FBFDF9';
        ctx.fill();
      } finally {
        ctx.restore();
      }
    } else {
      ctx.save();
      try {
        ctx.shadowColor = 'rgba(220, 236, 255, 0.44)';
        ctx.shadowBlur = 12;
        ctx.drawImage(diagramSource, diagLeft, diagTop, drawW, drawH);
      } finally {
        ctx.restore();
      }
    }
    ctx.drawImage(diagramSource, diagLeft, diagTop, drawW, drawH);

    // Crisp enlarged bold Arial V inside circuit diagram voltmeter
    drawBoldArialMeterGlyph(ctx, voltLeft, voltTop, voltW, voltH, 'V');

    // Crisp enlarged bold Arial A inside circuit diagram ammeter while it is still seated
    if (!ammeterGone) {
      drawBoldArialMeterGlyph(ctx, ammLeft, ammTop, ammW, ammH, 'A');
    }
  } finally {
    ctx.restore();
  }
}

/** Draw the title strip with Part 1 -> Part 2 palette cross-fade and no redundant banner box */
function drawCrossfadedTitle(
  ctx: CanvasRenderingContext2D,
  part1Baked: BakedBoilFrames,
  part2Baked: BakedBoilFrames,
  titleConfig: TitleConfig,
  timeSec: number,
  morphP: number, // 0 = pure Part 1 title, 1 = pure Part 2 title
): void {
  const seamlessConfig: TitleConfig = {
    ...titleConfig,
    entranceMode: 'immediate',
  };
  const effectivePart1: BakedBoilFrames = {
    ...part1Baked,
    palette: { ...part1Baked.palette, bannerBg: undefined },
  };
  const effectivePart2: BakedBoilFrames = {
    ...part2Baked,
    palette: { ...part2Baked.palette, bannerBg: undefined },
  };

  const samePalette = part1Baked.palette.id === part2Baked.palette.id;
  if (samePalette || morphP >= 0.999) {
    drawTitleOverlay(ctx, effectivePart2, seamlessConfig, timeSec, {
      drawGuide: titleConfig.showReferenceGuide,
    });
    return;
  }
  if (morphP <= 0.001) {
    drawTitleOverlay(ctx, effectivePart1, seamlessConfig, timeSec, {
      drawGuide: titleConfig.showReferenceGuide,
    });
    return;
  }

  // Overlapping smoothstep cross-fade prevents any mid-transition opacity dip
  const alpha1 = 1 - smoothstep(0.35, 1.0, morphP);
  const alpha2 = smoothstep(0.0, 0.65, morphP);

  drawTitleOverlay(
    ctx,
    effectivePart1,
    { ...seamlessConfig, textOpacity: titleConfig.textOpacity * alpha1 },
    timeSec,
    { drawGuide: false },
  );
  drawTitleOverlay(
    ctx,
    effectivePart2,
    { ...seamlessConfig, textOpacity: titleConfig.textOpacity * alpha2 },
    timeSec,
    { drawGuide: titleConfig.showReferenceGuide },
  );
}

/** Draws a full 1080x1920 frame for Part 2 */
export function drawPart2Frame(
  ctx: CanvasRenderingContext2D,
  bakedTitle: BakedBoilFrames,
  titleConfig: TitleConfig,
  assets: Part2Assets,
  part2Config: Part2Config,
  timeSec: number,
  part1BakedTitle?: BakedBoilFrames,
): void {
  // Always normalize core canvas state before painting a frame
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.setLineDash([]);

  const part1Baked = part1BakedTitle ?? bakedTitle;

  // 1. Exact blueprint grid background (always rendered as base layer)
  drawFullBlueprintBackground(ctx);

  // Target left-side layout matching original t=0.5s position
  const targetDrawW = CANVAS_WIDTH * part2Config.diagramScale;
  const targetDrawH = targetDrawW * (SRC_H / SRC_W);
  const targetScaleFactor = targetDrawW / SRC_W;
  const targetDiagCenterX = Math.min(392, (TRAY.left - 34) / 2);
  const targetDiagCenterY = part2Config.diagramYOffset;
  const targetDiagLeft = targetDiagCenterX - targetDrawW / 2;
  const targetDiagTop = targetDiagCenterY - targetDrawH / 2;

  // Centered hero circuit position matching measured core bbox of circuit-last-frame.png
  // (core x=[148..935] w=787, y=[459..1491] h=1032, center=(541.5, 975))
  const centeredCx = 540;
  const centeredCy = 975;
  const centeredDrawW = 816; // height = 816 * (495/408) = 990px, matches sketch mass

  // Original storyboard beats (after resuming at old t=0.5s)
  const T_FLY_START = 1.2;
  const T_FLY_END = 2.35;
  const T_AMM_EXIT_START = 2.75;
  const T_AMM_EXIT_END = 3.65;
  const T_VOLT_START = 3.65;
  const T_VOLT_DUR = 0.65;
  const T_RES_START = 3.85;
  const T_RES_DUR = 0.65;

  const useTransition = part2Config.animateEntrance;
  const morphDuration = Math.max(0.5, part2Config.transitionDurationSec || PART2_DEFAULT_TRANSITION_SEC);
  const centerHoldDuration = Math.max(0, part2Config.centerHoldDurationSec ?? PART2_DEFAULT_CENTER_HOLD_SEC);
  const bgFadeEnd = morphDuration * PART2_BG_FADE_RATIO;
  const sketchOutStart = morphDuration * PART2_SKETCH_OUT_START_RATIO;
  const sketchOutEnd = morphDuration * PART2_SKETCH_OUT_END_RATIO;
  const diagramInStart = morphDuration * PART2_DIAGRAM_IN_START_RATIO;
  const moveStart = morphDuration + centerHoldDuration;
  const moveEnd = moveStart + PART2_MOVE_DURATION;

  const inMorph = useTransition && timeSec < morphDuration;
  const inCenterHold =
    useTransition &&
    timeSec >= morphDuration &&
    timeSec < moveStart;
  const inMove =
    useTransition &&
    timeSec >= moveStart &&
    timeSec < moveEnd;

  // Map current time to original Part 2 timeline (old 0.0s–0.5s removed)
  const oldTime = useTransition
    ? PART2_OLD_RESUME_TIME + Math.max(0, timeSec - moveEnd)
    : PART2_OLD_RESUME_TIME + Math.max(0, timeSec);

  // --- Phase 1: 0.0s – morphDuration sequential transition from Part 1 ending frame ---
  if (inMorph) {
    // Sub-step 1 (0% -> 40%): Cream paper & bottom formula disappear first -> blue grid revealed
    const bgFadeEased = easeInOutCubic(clamp01(timeSec / bgFadeEnd));
    const paperAlpha = 1 - bgFadeEased;

    // (a) Fade pure cream paper (#F9FBF5) out to reveal blueprint blue grid first
    if (paperAlpha > 0.001) {
      ctx.save();
      ctx.globalAlpha = paperAlpha;
      ctx.fillStyle = '#F9FBF5';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }

    // (b) Bottom formula ("Pe = ? · ?" + red underline) fades out right with the cream paper
    const formulaAlpha = 1 - easeInOutCubic(clamp01(timeSec / Math.max(0.1, bgFadeEnd * 0.94)));
    if (formulaAlpha > 0.001) {
      ctx.save();
      ctx.globalAlpha = formulaAlpha;
      ctx.translate(0, (1 - formulaAlpha) * 16);
      drawFormulaStoryboard(ctx, PART1_TOTAL_DURATION);
      ctx.restore();
    }

    // (c) Transparent sketch cutout stays 100% solid opaque while paper & formula vanish,
    //     so there is zero blue bleed-through on the circuit; then fades OUT cleanly over 40%..74%.
    if (timeSec < sketchOutEnd) {
      const sketchImg = isImageReady(assets.sketchCutout) ? assets.sketchCutout : assets.lastFrame;
      if (isImageReady(sketchImg)) {
        const sketchAlpha =
          timeSec < sketchOutStart
            ? 1
            : 1 -
              easeInOutCubic(
                clamp01((timeSec - sketchOutStart) / (sketchOutEnd - sketchOutStart)),
              );
        if (sketchAlpha > 0.001) {
          ctx.save();
          ctx.globalAlpha = sketchAlpha;
          ctx.drawImage(sketchImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          ctx.restore();
        }
      }
    }

    // (d) New Part 2 circuit diagram fades IN over 68%..100% at the EXACT same centered position
    if (isImageReady(assets.diagram) && timeSec >= diagramInStart) {
      const inRaw = clamp01((timeSec - diagramInStart) / (morphDuration - diagramInStart));
      const inEased = easeOutCubic(inRaw);
      drawCircuitDiagram(
        ctx,
        assets.diagram,
        centeredCx,
        centeredCy,
        centeredDrawW,
        part2Config.backingMode,
        inEased,
        false,
      );
    }

    // Title seamlessly transitions from Part 1 palette to Part 2 palette along with background turning blue
    drawCrossfadedTitle(ctx, part1Baked, bakedTitle, titleConfig, timeSec, bgFadeEased);
    return;
  }

  // --- Phase 1.5: morphDuration – moveStart hold centered circuit diagram before shrinking left ---
  if (inCenterHold) {
    if (isImageReady(assets.diagram)) {
      drawCircuitDiagram(
        ctx,
        assets.diagram,
        centeredCx,
        centeredCy,
        centeredDrawW,
        part2Config.backingMode,
        1,
        false,
      );
    }
    drawCrossfadedTitle(ctx, part1Baked, bakedTitle, titleConfig, timeSec, 1);
    return;
  }

  // --- Phase 2: moveStart – moveEnd shrink & slide left to exact old t=0.5s position ---
  if (inMove) {
    const moveRaw = clamp01((timeSec - moveStart) / PART2_MOVE_DURATION);
    const moveEased = easeInOutCubic(moveRaw);

    const curCx = centeredCx + (targetDiagCenterX - centeredCx) * moveEased;
    const curCy = centeredCy + (targetDiagCenterY - centeredCy) * moveEased;
    const curDrawW = centeredDrawW + (targetDrawW - centeredDrawW) * moveEased;

    if (isImageReady(assets.diagram)) {
      drawCircuitDiagram(
        ctx,
        assets.diagram,
        curCx,
        curCy,
        curDrawW,
        part2Config.backingMode,
        1,
        false,
      );
    }

    // Right orange-yellow tray slides in smoothly as the circuit clears the right half
    const trayP = easeOutCubic(clamp01((moveRaw - 0.18) / 0.82));
    if (trayP > 0.001) {
      ctx.save();
      ctx.globalAlpha = trayP;
      ctx.translate((1 - trayP) * 90, 0);
      drawSimpleTrayFill(ctx);
      drawSimpleTrayBorder(ctx);
      ctx.restore();
    }

    drawCrossfadedTitle(ctx, part1Baked, bakedTitle, titleConfig, timeSec, 1);
    return;
  }

  // --- Phase 3: Continue original Part 2 animation seamlessly from old t=0.5s onward ---
  const ammLeft = targetDiagLeft + AMMETER_SRC.x * targetScaleFactor;
  const ammTopBase = targetDiagTop + AMMETER_SRC.y * targetScaleFactor;
  const ammW = AMMETER_SRC.w * targetScaleFactor;
  const ammH = AMMETER_SRC.h * targetScaleFactor;
  const ammStartCx = ammLeft + ammW / 2;
  const ammStartCy = ammTopBase + ammH / 2;

  const voltW = VOLTMETER_SRC.w * targetScaleFactor;
  const voltH = VOLTMETER_SRC.h * targetScaleFactor;

  const resW = 216;
  const resH = isImageReady(assets.resistor)
    ? resW * (assets.resistor.naturalHeight / assets.resistor.naturalWidth)
    : 56;

  // 2. Draw Left Circuit Diagram (already settled at alpha=1, offsetY=0)
  // Once ammeter flies out (~5.5s at default timing), extend both wire ends into one continuous red wire
  // and smoothly transition the left dark wire down to the rheostat into the exact same red.
  const ammeterGone = oldTime >= T_FLY_START;
  const T_WIRE_MERGE_START = 1.25;
  const T_WIRE_MERGE_DUR = 0.65;
  const wireMergeP = ammeterGone
    ? easeInOutCubic(clamp01((oldTime - T_WIRE_MERGE_START) / T_WIRE_MERGE_DUR))
    : 0;
  if (isImageReady(assets.diagram)) {
    drawCircuitDiagram(
      ctx,
      assets.diagram,
      targetDiagCenterX,
      targetDiagCenterY,
      targetDrawW,
      part2Config.backingMode,
      1,
      ammeterGone,
      wireMergeP,
    );
  }

  // 3. Draw Simple Orange-Yellow Rounded Box Fill
  const tray = drawSimpleTrayFill(ctx);

  // Tool box item dimensions (0.8x of previous/circuit size)
  const trayAmmW = ammW * TRAY_ITEM_SCALE;
  const trayAmmH = ammH * TRAY_ITEM_SCALE;
  const trayVoltW = voltW * TRAY_ITEM_SCALE;
  const trayVoltH = voltH * TRAY_ITEM_SCALE;
  const trayResW = resW * TRAY_ITEM_SCALE;
  const trayResH = resH * TRAY_ITEM_SCALE;

  // Clean vertical positions inside the scaled box (resistor shifted down ~10mm / +140px)
  const ammSlotY = tray.innerY + 38 + trayAmmH / 2;
  const voltSlotY = tray.innerY + 38 + trayVoltH / 2;
  const resSlotY = voltSlotY + trayVoltH / 2 + 204 + trayResH / 2;

  // 4. Inside Clipped Rounded Box: Ammeter slides up and disappears, then Voltmeter -> Fixed Resistor appear top-to-bottom
  ctx.save();
  try {
    roundRectPath(
      ctx,
      TRAY.left + 2,
      TRAY.top + 2,
      TRAY.right - TRAY.left - 4,
      TRAY.bottom - TRAY.top - 4,
      TRAY.radius - 2,
    );
    ctx.clip();

    // Ammeter inside box from landing (old 2.35s) until fully slid out above top edge (old 3.65s)
    if (isImageReady(assets.ammeter) && oldTime >= T_FLY_END && oldTime < T_AMM_EXIT_END) {
      let y = ammSlotY;
      if (oldTime >= T_AMM_EXIT_START) {
        const p = easeInCubic(
          clamp01((oldTime - T_AMM_EXIT_START) / (T_AMM_EXIT_END - T_AMM_EXIT_START)),
        );
        const exitDist = ammSlotY + trayAmmH / 2 - TRAY.top + 18;
        y = ammSlotY - exitDist * p;
      }
      drawMeterSprite(ctx, assets.ammeter, tray.centerX, y, trayAmmW, trayAmmH, 'A');
    }

    const voltStartY = TRAY.bottom + 10;
    const resStartY = TRAY.bottom + 10;

    // Voltmeter appears from bottom of tool box and quickly slides to top slot
    if (isImageReady(assets.voltmeter) && oldTime >= T_VOLT_START) {
      const p = easeOutCubic(clamp01((oldTime - T_VOLT_START) / T_VOLT_DUR));
      const currVoltY = voltStartY - (voltStartY - voltSlotY) * p;
      const alpha = clamp01(p * 3.5);
      ctx.save();
      try {
        ctx.globalAlpha = alpha;
        drawMeterSprite(ctx, assets.voltmeter, tray.centerX, currVoltY, trayVoltW, trayVoltH, 'V');
      } finally {
        ctx.restore();
      }
    }

    // Fixed resistor appears from bottom of tool box and quickly slides beneath voltmeter
    if (isImageReady(assets.resistor) && oldTime >= T_RES_START) {
      const p = easeOutCubic(clamp01((oldTime - T_RES_START) / T_RES_DUR));
      const currResY = resStartY - (resStartY - resSlotY) * p;
      const alpha = clamp01(p * 3.5);
      ctx.save();
      try {
        ctx.globalAlpha = alpha;
        ctx.translate(tray.centerX, currResY);
        ctx.shadowColor = 'rgba(12, 16, 28, 0.22)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(assets.resistor, -trayResW / 2, -trayResH / 2, trayResW, trayResH);
      } finally {
        ctx.restore();
      }
    }
  } finally {
    ctx.restore(); // guarantee box clip is ALWAYS popped even if anything throws
  }

  // Subtle outer border drawn on top so sliding ammeter tucks neatly behind the border edge
  drawSimpleTrayBorder(ctx);

  // Yellow rounded "伏阻法" label box appears above the tray as voltmeter & resistor settle
  if (oldTime >= T_RES_START) {
    drawMethodBadge(ctx, clamp01((oldTime - T_RES_START) / 0.5));
  }

  // Red rounded highlight boxes appear simultaneously after voltmeter & resistor finish settling and hold
  const T_HIGHLIGHT_START = T_RES_START + T_RES_DUR; // 4.50s (oldTime)
  if (oldTime >= T_HIGHLIGHT_START) {
    const hlProgress = clamp01((oldTime - T_HIGHLIGHT_START) / 0.45);
    const diagVoltLeft = targetDiagLeft + VOLTMETER_SRC.x * targetScaleFactor;
    const diagVoltTop = targetDiagTop + VOLTMETER_SRC.y * targetScaleFactor;

    drawRedHighlightBox(
      ctx,
      diagVoltLeft - 10,
      diagVoltTop - 10,
      voltW + 20,
      voltH + 20,
      20,
      hlProgress,
    );
    drawRedHighlightBox(
      ctx,
      tray.centerX - trayVoltW / 2 - 14,
      voltSlotY - trayVoltH / 2 - 12,
      trayVoltW + 28,
      trayVoltH + 24,
      18,
      hlProgress,
    );
    drawRedHighlightBox(
      ctx,
      tray.centerX - trayResW / 2 - 14,
      resSlotY - trayResH / 2 - 18,
      trayResW + 28,
      trayResH + 36,
      16,
      hlProgress,
    );
  }

  // 5. Flying Ammeter (unclipped!) shrinks smoothly from 1.0x -> 0.8x during flight into orange-yellow box (old 1.2s -> 2.35s)
  if (isImageReady(assets.ammeter) && oldTime >= T_FLY_START && oldTime < T_FLY_END) {
    const p = easeInOutCubic(clamp01((oldTime - T_FLY_START) / (T_FLY_END - T_FLY_START)));
    const arcY = -110 * Math.sin(p * Math.PI);
    const x = ammStartCx + (tray.centerX - ammStartCx) * p;
    const y = ammStartCy + (ammSlotY - ammStartCy) * p + arcY;
    const sc = 1 + (TRAY_ITEM_SCALE - 1) * p;

    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      drawMeterSprite(ctx, assets.ammeter, 0, 0, ammW, ammH, 'A');
    } finally {
      ctx.restore();
    }
  }

  // 6. Exact Part 1 wobbling hatched title (bannerBg suppressed because full canvas is blue grid)
  drawCrossfadedTitle(ctx, part1Baked, bakedTitle, titleConfig, timeSec, 1);
}

/** Export Part 2 blueprint animation (with denoised voiceover audio) as a 1080x1920 WebM video */
export async function exportPart2Video(
  bakedTitle: BakedBoilFrames,
  titleConfig: TitleConfig,
  assets: Part2Assets,
  part2Config: Part2Config,
  onProgress: (p: { progress: number; statusText: string }) => void,
  signal?: AbortSignal,
  part1BakedTitle?: BakedBoilFrames,
): Promise<{ blob: Blob; filename: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas2D 导出');

  const duration = Math.max(4, part2Config.durationSec);
  drawPart2Frame(ctx, bakedTitle, titleConfig, assets, part2Config, 0, part1BakedTitle);

  const canvasStream = canvas.captureStream(30);
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  let hasAudioTrack = false;
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // Attempt to load & mux the gently denoised voiceover WAV track
  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtxCtor) {
      const resp = await fetch(PART2_VOICEOVER_URL, { signal });
      if (resp.ok) {
        const arrayBuf = await resp.arrayBuffer();
        audioCtx = new AudioCtxCtor();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume().catch(() => {});
        }
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuf.slice(0));
        const dest = audioCtx.createMediaStreamDestination();
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = audioBuffer;
        audioSource.connect(dest);
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          combinedTracks.push(...audioTracks);
          hasAudioTrack = true;
        }
      }
    }
  } catch (err) {
    if (signal?.aborted) throw new Error('已取消导出');
    console.warn('Part2 voiceover mux skipped:', err);
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      audioSource = null;
    }
  }

  const stream = new MediaStream(combinedTracks);
  const candidates = hasAudioTrack
    ? [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ]
    : [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ];
  const mimeType =
    candidates.find(
      (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m),
    ) || 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 2_000_000,
    ...(hasAudioTrack ? { audioBitsPerSecond: 128_000 } : {}),
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    let rafId = 0;
    let finished = false;
    const startWall = performance.now();

    const cleanup = () => {
      finished = true;
      cancelAnimationFrame(rafId);
      if (audioSource) {
        try {
          audioSource.stop();
        } catch {
          // already stopped
        }
        audioSource = null;
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      canvasStream.getTracks().forEach((t) => t.stop());
      stream.getTracks().forEach((t) => t.stop());
    };

    signal?.addEventListener(
      'abort',
      () => {
        if (finished) return;
        cleanup();
        if (recorder.state !== 'inactive') recorder.stop();
        reject(new Error('已取消导出'));
      },
      { once: true },
    );

    recorder.onerror = () => {
      cleanup();
      reject(new Error('第2段视频编码失败'));
    };

    recorder.onstop = () => {
      if (signal?.aborted) return;
      resolve({
        blob: new Blob(chunks, { type: mimeType }),
        filename: `第2段_蓝图工具区动画_${duration.toFixed(1)}s.webm`,
      });
    };

    const tick = () => {
      if (finished) return;
      const t = Math.min(duration, (performance.now() - startWall) / 1000);
      drawPart2Frame(ctx, bakedTitle, titleConfig, assets, part2Config, t, part1BakedTitle);
      onProgress({
        progress: Math.min(0.99, t / duration),
        statusText: `正在合成第2段 ${t.toFixed(1)}s / ${duration.toFixed(1)}s`,
      });

      if (t >= duration) {
        onProgress({ progress: 1, statusText: '正在打包第2段视频…' });
        cleanup();
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    recorder.start(100);
    if (audioSource) {
      try {
        audioSource.start(0);
      } catch {
        // ignore if unable to start
      }
    }
    rafId = requestAnimationFrame(tick);
  });
}

export function exportPart2Snapshot(
  bakedTitle: BakedBoilFrames,
  titleConfig: TitleConfig,
  assets: Part2Assets,
  part2Config: Part2Config,
  timeSec: number,
  part1BakedTitle?: BakedBoilFrames,
): void {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawPart2Frame(ctx, bakedTitle, titleConfig, assets, part2Config, timeSec, part1BakedTitle);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `第2段_蓝图工具区_${timeSec.toFixed(1)}s.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}

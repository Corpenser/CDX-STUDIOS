import { SandboxSimulation } from './simulation';
import { BrushShape, ToolId } from './types';

export interface OverlayState {
  showVectors: boolean;
  cursorGridX: number;
  cursorGridY: number;
  cursorInside: boolean;
  brushRadius: number;
  brushShape: BrushShape;
  activeTool: ToolId;
  activeWellId: string | null;
  pinchActive: boolean;
}

/**
 * Lightweight 2D overlay renderer for razor-sharp gravity vector arrows,
 * interactive gravity well handles, brush ring preview, and Lookup crosshairs.
 */
export function drawVectorAndHudOverlay(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  sim: SandboxSimulation,
  state: OverlayState
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.floor(cssWidth * dpr));
  const targetH = Math.max(1, Math.floor(cssHeight * dpr));
  if (ctx.canvas.width !== targetW || ctx.canvas.height !== targetH) {
    ctx.canvas.width = targetW;
    ctx.canvas.height = targetH;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const scaleX = cssWidth / sim.width;
  const scaleY = cssHeight / sim.height;

  // 1. Gravitational Vector Field Visualization
  if (state.showVectors) {
    const cols = cssWidth < 600 ? 11 : 18;
    const rows = cssHeight < 360 ? 6 : 10;
    const stepX = sim.width / cols;
    const stepY = sim.height / rows;

    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';

    for (let r = 0; r < rows; r++) {
      const gyCell = (r + 0.5) * stepY;
      const py = gyCell * scaleY;
      for (let c = 0; c < cols; c++) {
        const gxCell = (c + 0.5) * stepX;
        const px = gxCell * scaleX;
        const { gx, gy } = sim.computeGravityAt(gxCell, gyCell);
        const mag = Math.hypot(gx, gy);
        if (mag < 0.25) {
          // Draw tiny neutral dot in zero-G zones
          ctx.fillStyle = 'rgba(148, 163, 184, 0.26)';
          ctx.beginPath();
          ctx.arc(px, py, 1.3, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const normLen = Math.min(1, mag / 26);
        const arrowLen = 8 + normLen * 15;
        const angle = Math.atan2(gy, gx);
        const ex = px + Math.cos(angle) * arrowLen;
        const ey = py + Math.sin(angle) * arrowLen;

        // Calibrated cobalt -> cyan -> amber color ramp by gravitational magnitude
        const hue = 212 - normLen * 175;
        const alpha = 0.26 + normLen * 0.42;
        ctx.strokeStyle = `hsla(${hue}, 92%, 64%, ${alpha})`;
        ctx.fillStyle = `hsla(${hue}, 92%, 68%, ${alpha + 0.1})`;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Crisp arrowhead
        const head = 4.2;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - head * Math.cos(angle - 0.55), ey - head * Math.sin(angle - 0.55));
        ctx.lineTo(ex - head * Math.cos(angle + 0.55), ey - head * Math.sin(angle + 0.55));
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 2. Interactive Gravity Wells (always visible when present)
  for (let i = 0; i < sim.gravityWells.length; i++) {
    const w = sim.gravityWells[i];
    const wx = w.x * scaleX;
    const wy = w.y * scaleY;
    const isAttractor = w.strength >= 0;
    const isSelected = state.activeWellId === w.id;
    const color = isAttractor ? '#38A3FF' : '#FF9F0A';

    // Outer influence ring
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = isAttractor ? 'rgba(56, 163, 255, 0.32)' : 'rgba(255, 159, 10, 0.32)';
    ctx.lineWidth = isSelected ? 1.6 : 1;
    ctx.beginPath();
    ctx.arc(wx, wy, Math.min(86, w.radius * scaleX * 0.72), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Core node
    ctx.fillStyle = isAttractor ? 'rgba(10, 132, 255, 0.22)' : 'rgba(255, 159, 10, 0.22)';
    ctx.beginPath();
    ctx.arc(wx, wy, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.arc(wx, wy, 9, 0, Math.PI * 2);
    ctx.stroke();

    // Plus / Minus polarity glyph
    ctx.strokeStyle = '#F5F5F7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wx - 4, wy);
    ctx.lineTo(wx + 4, wy);
    if (isAttractor) {
      ctx.moveTo(wx, wy - 4);
      ctx.lineTo(wx, wy + 4);
    }
    ctx.stroke();

    // Compact label
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(245, 245, 247, 0.86)';
    ctx.textAlign = 'center';
    ctx.fillText(`${w.strength > 0 ? '+' : ''}${Math.round(w.strength)}G`, wx, wy - 16);
  }

  // 3. Brush Preview Ring or Lookup Crosshair
  if (state.cursorInside) {
    const cx = state.cursorGridX * scaleX;
    const cy = state.cursorGridY * scaleY;

    if (state.activeTool === 'lookup' || state.activeTool === 'pick') {
      ctx.strokeStyle = 'rgba(245, 245, 247, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx - 3, cy);
      ctx.moveTo(cx + 3, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy - 3);
      ctx.moveTo(cx, cy + 3);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
    } else if (state.activeTool !== 'gravity') {
      const rx = Math.max(4, state.brushRadius * scaleX);
      const ry = Math.max(4, state.brushRadius * scaleY);
      ctx.strokeStyle = state.pinchActive
        ? 'rgba(10, 132, 255, 0.95)'
        : state.activeTool === 'erase'
          ? 'rgba(255, 107, 157, 0.82)'
          : state.activeTool === 'heat'
            ? 'rgba(255, 69, 58, 0.85)'
            : state.activeTool === 'cool'
              ? 'rgba(56, 163, 255, 0.85)'
              : 'rgba(245, 245, 247, 0.65)';
      ctx.lineWidth = state.pinchActive ? 2 : 1.25;
      if (state.brushShape === 'square') {
        ctx.strokeRect(cx - rx, cy - ry, rx * 2, ry * 2);
      } else {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

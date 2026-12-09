import type { Layout } from './base';

export type Rect = { x: number; y: number; w: number; h: number };
export type Placed = { rects: Record<string, Rect>; overflow?: { rect: Rect; count: number } };

const GAP = 12;

/** The shared browser streams at 16:9; keep its tile at 16:9 so there are no black bars. */
function fit(id: string, r: Rect): Rect {
  if (id !== 'browser') return r;
  const a = 16 / 9;
  if (r.w / r.h > a) {
    const w = r.h * a;
    return { x: r.x + (r.w - w) / 2, y: r.y, w, h: r.h };
  }
  const h = r.w / a;
  return { x: r.x, y: r.y + (r.h - h) / 2, w: r.w, h };
}

/** Best grid for n tiles of a given aspect inside W x H. */
function grid(n: number, W: number, H: number, aspect = 16 / 9) {
  let best = { cols: 1, rows: n, w: 0, h: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = (W - (cols - 1) * GAP) / cols;
    const ch = (H - (rows - 1) * GAP) / rows;
    const w = Math.min(cw, ch * aspect);
    const h = w / aspect;
    if (w > best.w) best = { cols, rows, w, h };
  }
  return best;
}

function tiled(ids: string[], W: number, H: number, maxTiles: number): Placed {
  const rects: Record<string, Rect> = {};
  const over = ids.length > maxTiles ? ids.length - (maxTiles - 1) : 0;
  const shown = over ? ids.slice(0, maxTiles - 1) : ids;
  const n = shown.length + (over ? 1 : 0);
  if (!n) return { rects };
  // faces read best at 4:3 (two people sit side by side); with the browser in the grid, use 16:9
  const g = grid(n, W, H, ids.includes('browser') ? 16 / 9 : 4 / 3);
  const totalH = g.rows * g.h + (g.rows - 1) * GAP;
  const y0 = (H - totalH) / 2;
  const cells: Rect[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / g.cols);
    const inRow = r === g.rows - 1 ? n - r * g.cols : g.cols;
    const rowW = inRow * g.w + (inRow - 1) * GAP;
    const c = i - r * g.cols;
    cells.push({ x: (W - rowW) / 2 + c * (g.w + GAP), y: y0 + r * (g.h + GAP), w: g.w, h: g.h });
  }
  shown.forEach((id, i) => (rects[id] = cells[i]));
  return { rects, overflow: over ? { rect: cells[n - 1], count: over } : undefined };
}

/**
 * Where every tile goes. `focus` is the big tile (the shared browser or a pinned person).
 * Tiles not in the result stay mounted but hidden, so the browser session never drops.
 */
export function place(
  layout: Layout,
  ids: string[],
  focus: string | null,
  W: number,
  H: number,
  maxTiles: number,
): Placed {
  if (!ids.length || W <= 0 || H <= 0) return { rects: {} };
  const effective: Layout =
    layout === 'auto' ? (focus && (focus === 'browser' || ids.length > 2) ? 'sidebar' : 'tiled') : layout;
  const f = focus && ids.includes(focus) ? focus : ids[0];

  if (effective === 'tiled') return tiled(ids, W, H, maxTiles);

  if (effective === 'spotlight' || ids.length === 1) {
    return { rects: { [f]: fit(f, { x: 0, y: 0, w: W, h: H }) } };
  }

  // sidebar: the focus takes the stage, everyone else sits in a rail on the right
  const railW = Math.round(Math.min(280, Math.max(180, W * 0.2)));
  const tileH = Math.round((railW * 3) / 4);
  const rest = ids.filter((id) => id !== f);
  const room = Math.max(1, Math.floor((H + GAP) / (tileH + GAP)));
  const cap = Math.min(room, Math.max(1, maxTiles - 1));
  const over = rest.length > cap ? rest.length - (cap - 1) : 0;
  const shown = over ? rest.slice(0, cap - 1) : rest;
  const rects: Record<string, Rect> = { [f]: fit(f, { x: 0, y: 0, w: W - railW - GAP, h: H }) };
  const n = shown.length + (over ? 1 : 0);
  const totalH = n * tileH + (n - 1) * GAP;
  const y0 = Math.max(0, (H - totalH) / 2);
  shown.forEach((id, i) => (rects[id] = { x: W - railW, y: y0 + i * (tileH + GAP), w: railW, h: tileH }));
  return {
    rects,
    overflow: over
      ? { rect: { x: W - railW, y: y0 + shown.length * (tileH + GAP), w: railW, h: tileH }, count: over }
      : undefined,
  };
}

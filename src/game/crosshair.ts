export type CrosshairStyle = 'classic' | 'ring' | 'tactical' | 'chevron' | 'box' | 'dot';
export type CrosshairSize = 'sm' | 'md' | 'lg';

export interface CrosshairConfig {
  style: CrosshairStyle;
  color: string;
  size: CrosshairSize;
  dot: boolean;
  dynamic: boolean;
}

export const CROSSHAIR_STYLES: {id: CrosshairStyle; label: string}[] = [
  {id: 'classic', label: 'Classic'},
  {id: 'ring', label: 'Ring'},
  {id: 'tactical', label: 'Tactical T'},
  {id: 'chevron', label: 'Chevron'},
  {id: 'box', label: 'Pixel Box'},
  {id: 'dot', label: 'Min Dot'},
];

export const CROSSHAIR_COLORS: {hex: string; name: string}[] = [
  {hex: '#ffffff', name: 'White'},
  {hex: '#ff5a4d', name: 'Crimson'},
  {hex: '#6af0ff', name: 'Cyan'},
  {hex: '#4dff88', name: 'Neon'},
  {hex: '#ffd24a', name: 'Gold'},
  {hex: '#ff4ad8', name: 'Magenta'},
];

export const DEFAULT_CROSSHAIR: CrosshairConfig = {
  style: 'classic',
  color: '#6af0ff',
  size: 'md',
  dot: true,
  dynamic: true,
};

export function renderCrosshairSVG(
  cfg: CrosshairConfig,
  spreadPx = 0,
  svgSize = 64
): string {
  const c = cfg.color || '#ffffff';
  const s = cfg.size === 'sm' ? 0.78 : cfg.size === 'lg' ? 1.32 : 1.0;
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const gap = (cfg.dynamic ? spreadPx : 0) + 5 * s;
  const len = 7 * s;
  const sw = Math.max(1.8, 2.2 * s);
  const dotR = Math.max(1.5, 1.8 * s);
  const dotEl =
    cfg.dot || cfg.style === 'dot'
      ? `<circle cx="${cx}" cy="${cy}" r="${cfg.style === 'dot' ? dotR * 1.35 : dotR}" fill="${c}"/>`
      : '';

  let shapes = '';
  if (cfg.style === 'classic') {
    shapes = `
      <line x1="${cx}" y1="${cy - gap - len}" x2="${cx}" y2="${cy - gap}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <line x1="${cx}" y1="${cy + gap}" x2="${cx}" y2="${cy + gap + len}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <line x1="${cx - gap - len}" y1="${cy}" x2="${cx - gap}" y2="${cy}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <line x1="${cx + gap}" y1="${cy}" x2="${cx + gap + len}" y2="${cy}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
    `;
  } else if (cfg.style === 'ring') {
    const r = 8 * s + (cfg.dynamic ? spreadPx * 0.65 : 0);
    shapes = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
  } else if (cfg.style === 'tactical') {
    shapes = `
      <line x1="${cx}" y1="${cy + gap}" x2="${cx}" y2="${cy + gap + len}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <line x1="${cx - gap - len}" y1="${cy}" x2="${cx - gap}" y2="${cy}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <line x1="${cx + gap}" y1="${cy}" x2="${cx + gap + len}" y2="${cy}" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
    `;
  } else if (cfg.style === 'chevron') {
    const off = (cfg.dynamic ? spreadPx * 0.55 : 0) + 1.5 * s;
    const w = 7.5 * s;
    const h = 6.5 * s;
    shapes = `
      <polyline points="${cx - w},${cy + off + h} ${cx},${cy + off} ${cx + w},${cy + off + h}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square" stroke-linejoin="miter"/>
    `;
  } else if (cfg.style === 'box') {
    const b = 7 * s + (cfg.dynamic ? spreadPx * 0.6 : 0);
    const arm = 4.5 * s;
    shapes = `
      <polyline points="${cx - b},${cy - b + arm} ${cx - b},${cy - b} ${cx - b + arm},${cy - b}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <polyline points="${cx + b - arm},${cy - b} ${cx + b},${cy - b} ${cx + b},${cy - b + arm}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <polyline points="${cx - b},${cy + b - arm} ${cx - b},${cy + b} ${cx - b + arm},${cy + b}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
      <polyline points="${cx + b - arm},${cy + b} ${cx + b},${cy + b} ${cx + b},${cy + b - arm}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="square"/>
    `;
  }

  return `<svg width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}" xmlns="http://www.w3.org/2000/svg">${shapes}${dotEl}</svg>`;
}

export function renderHitmarkerSVG(color = '#ff5a4d'): string {
  return `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <line x1="3" y1="3" x2="8" y2="8" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/>
    <line x1="21" y1="3" x2="16" y2="8" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/>
    <line x1="3" y1="21" x2="8" y2="16" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/>
    <line x1="21" y1="21" x2="16" y2="16" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/>
  </svg>`;
}

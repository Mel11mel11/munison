// Watercolour-style textures painted on a canvas at runtime, so the illustrated map needs no image assets.
import { mulberry32 } from '../music/dna';

export interface TextureImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!];
}

function toImage(ctx: CanvasRenderingContext2D, size: number): TextureImage {
  const img = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: img.data };
}

// Soft blotches drawn with wrap-around so the tile repeats without visible seams.
function blot(ctx: CanvasRenderingContext2D, size: number, x: number, y: number, r: number, color: string) {
  for (const dx of [-size, 0, size])
    for (const dy of [-size, 0, size]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
}

export function watercolor(base: string, light: string, dark: string, seed: number, size = 256): TextureImage {
  const rand = mulberry32(seed);
  const [, ctx] = canvas(size);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) blot(ctx, size, rand() * size, rand() * size, 20 + rand() * 70, rand() < 0.55 ? light : dark);
  // Pigment speckles and a few paper-white flecks, like the reference illustration.
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = rand() < 0.75 ? 'rgba(0,40,50,0.06)' : 'rgba(255,255,255,0.5)';
    const r = rand() * 1.4 + 0.3;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return toImage(ctx, size);
}

// Small hand-drawn trees on a transparent tile, laid over parks and woods.
export function treePattern(size = 96): TextureImage {
  const [, ctx] = canvas(size);
  const tree = (x: number, y: number, s: number) => {
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#2f5b3d';
    ctx.fillStyle = 'rgba(126,178,112,0.95)';
    ctx.beginPath();
    ctx.ellipse(x, y - 9 * s, 5.5 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 16 * s);
    for (let k = 0; k < 3; k++) {
      ctx.moveTo(x, y - (6 + k * 4) * s);
      ctx.lineTo(x - 3 * s, y - (9 + k * 4) * s);
      ctx.moveTo(x, y - (6 + k * 4) * s);
      ctx.lineTo(x + 3 * s, y - (9 + k * 4) * s);
    }
    ctx.stroke();
  };
  tree(22, 40, 1);
  tree(70, 88, 0.9);
  tree(74, 34, 0.75);
  return toImage(ctx, size);
}

export const TEXTURES: Record<string, () => TextureImage> = {
  'wc-land': () => watercolor('#36bcd6', 'rgba(140,232,245,0.5)', 'rgba(14,140,176,0.35)', 11),
  'wc-water': () => watercolor('#1f86b8', 'rgba(110,200,235,0.45)', 'rgba(10,80,135,0.45)', 23),
  'wc-park': () => watercolor('#9fd88f', 'rgba(205,240,180,0.6)', 'rgba(86,168,96,0.4)', 37),
  trees: () => treePattern(),
};

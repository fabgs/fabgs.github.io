/** Azar con semilla, tramado y ruido: lo que comparten el cielo y los planetas. */

/** Generador con semilla (mulberry32): la misma semilla da siempre el mismo dibujo */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Umbral de tramado ordenado (Bayer 4×4) para el píxel (x, y), entre 0 y 1 */
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const SIZE = 64;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Ruido de valor en 2D, suave, entre 0 y 1. Con `wrapX`, se repite cada
 * `wrapX` celdas en horizontal: sirve para envolver un planeta sin costura.
 */
export function valueNoise(seed: number, wrapX = 0): (x: number, y: number) => number {
  const rand = mulberry32(seed);
  const grid = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const at = (ix: number, iy: number) => grid[mod(iy, SIZE) * SIZE + mod(wrapX ? mod(ix, wrapX) : ix, SIZE)];

  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(ix, iy);
    const b = at(ix + 1, iy);
    const c = at(ix, iy + 1);
    const d = at(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

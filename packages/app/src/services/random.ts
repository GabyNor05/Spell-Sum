export function shuffle<T>(a: readonly T[]): T[] {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const rint = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

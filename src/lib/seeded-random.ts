export function seededRandom(seed: number): number {
  let value = Math.imul(seed + 17, 2654435761) >>> 0;
  value = (value ^ (value >>> 15)) >>> 0;
  value = Math.imul(value, 2246822507) >>> 0;
  value = (value ^ (value >>> 13)) >>> 0;

  return value / 4294967296;
}

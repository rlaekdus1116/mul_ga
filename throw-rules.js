export function gradeThrow(x, y, power) {
  const perfect = Math.hypot(x, y) <= 0.43 && power >= 0.62 && power <= 0.91;
  return perfect ? 2 : 1;
}

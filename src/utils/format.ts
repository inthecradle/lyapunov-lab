/** Avoid showing negative zero in four-decimal readouts. */
export function formatFixed4(value: number): string {
  return (Math.abs(value) < 0.00005 ? 0 : value).toFixed(4);
}

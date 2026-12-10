/** The persisted value with four decimals and the same value as a percentage. */
export function formatMetric(value: number): string {
  return `${value.toFixed(4)} (${(value * 100).toFixed(2)}%)`;
}

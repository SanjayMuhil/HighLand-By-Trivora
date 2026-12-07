const inrTwoDecimals = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrZeroDecimals = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatInr(amount: number, showDecimals = false): string {
  return showDecimals ? inrTwoDecimals.format(amount) : inrZeroDecimals.format(Math.round(amount));
}

export function formatInrNight(amount: number): string {
  return `${inrTwoDecimals.format(amount)} / night`;
}

export function getScoreLabel(score: number): string {
  if (score >= 9.5) return 'Exceptional';
  if (score >= 9.0) return 'Wonderful';
  if (score >= 8.5) return 'Excellent';
  if (score >= 8.0) return 'Very good';
  return 'Good';
}

const minuteRows = [
  [10, 12, 9, 11, 120],
  [11, 13, 10, 12, 145],
  [12, 12.5, 9, 10, 160],
  [10, 11.5, 9.5, 11, 130],
] as const;

export const fixtureBars = minuteRows.map(([open, high, low, close, volume], minute) => ({
  time: 1735689600 + minute * 60, open, high, low, close, volume,
}));

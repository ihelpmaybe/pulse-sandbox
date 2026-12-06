/** Legacy desk quotes inherit the venue of their owning node. */
export function quoteForVenue<T extends { venueId?: string }>(
  quote: T | null | undefined,
  venueId: string,
): T | null {
  if (!quote || (quote.venueId != null && quote.venueId !== venueId)) return null;
  return quote;
}

import { format } from 'date-fns';
import type { Outfit, OutfitRating } from '../types/outfit';

export const RATINGS: Array<{ value: OutfitRating; label: string; emoji: string }> = [
  { value: 1, label: 'Loved it', emoji: '⭐️' },
  { value: 0, label: 'Meh', emoji: '😐' },
  { value: -1, label: 'Nope', emoji: '💩' },
];

/** Outfits have no name of their own, so use the note's first line, then the date */
export function outfitTitle(outfit: Outfit): string {
  return outfit.notes?.split('\n')[0]?.trim() || format(outfit.createdAt, 'EEEE d MMM');
}

export function outfitSummary(outfit: Outfit): string {
  const rating = RATINGS.find((r) => r.value === outfit.rating);
  const count = `${outfit.itemIds.length} ${outfit.itemIds.length === 1 ? 'item' : 'items'}`;
  return rating ? `${count} · ${rating.label}` : count;
}

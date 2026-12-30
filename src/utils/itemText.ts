import type { WardrobeItem } from '../types/wardrobe';
import { CATEGORY_TITLES } from './categories';
import { getDaysAgo } from './dateFormatter';

export function itemTitle(item: WardrobeItem): string {
  return item.brand || item.subCategory || CATEGORY_TITLES[item.category] || 'Item';
}

export function wornLabel(count: number): string {
  return count === 0 ? 'Never worn' : `Worn ${count}×`;
}

export function costPerWear(item: WardrobeItem): number | null {
  return item.price !== undefined && item.wearCount > 0 ? item.price / item.wearCount : null;
}

/** A playful badge for pieces that earn one */
export function itemSticker(item: WardrobeItem): string | null {
  const since = getDaysAgo(30);
  const recentWears = item.wearHistory.filter((date) => date >= since).length;
  if (recentWears >= 4) return 'On repeat';
  if (item.wearCount >= 25) return 'MVP piece';
  return null;
}

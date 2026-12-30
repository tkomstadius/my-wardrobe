import { isSameDay } from 'date-fns';
import type { WardrobeItem } from '../types/wardrobe';
import { getDaysAgo, getLastWornDate } from './dateFormatter';

function getItemsWornOnDate(items: WardrobeItem[], targetDate: Date): WardrobeItem[] {
  return items.filter(({ wearHistory }) => {
    const lastWorn = wearHistory?.at(-1);

    return lastWorn && isSameDay(new Date(lastWorn), targetDate);
  });
}

export function getItemsWornToday(items: WardrobeItem[]): WardrobeItem[] {
  return getItemsWornOnDate(items, new Date());
}

/**
 * Check if a single item was worn today
 */
export function isWornToday(item: WardrobeItem): boolean {
  if (!item.wearHistory || item.wearHistory.length === 0) {
    return false;
  }

  return getItemsWornOnDate([item], new Date()).length > 0;
}

/**
 * Items last worn on or after `since`, most recently worn first
 */
export function getRecentlyWornItems(items: WardrobeItem[], since: Date): WardrobeItem[] {
  return items
    .map((item) => ({ item, lastWorn: getLastWornDate(item.wearHistory) }))
    .filter((entry): entry is { item: WardrobeItem; lastWorn: Date } =>
      Boolean(entry.lastWorn && new Date(entry.lastWorn) >= since),
    )
    .sort((a, b) => new Date(b.lastWorn).getTime() - new Date(a.lastWorn).getTime())
    .map(({ item }) => item);
}

/**
 * Get items that haven't been worn in a specified number of days
 */
export function getNeglectedItems(items: WardrobeItem[], daysThreshold = 30): WardrobeItem[] {
  const thresholdDate = getDaysAgo(daysThreshold);

  return items
    .filter((item) => {
      // Never worn items are considered neglected
      if (!item.wearHistory || item.wearHistory.length === 0) {
        return true;
      }

      // Get the last worn date
      const lastWorn = item.wearHistory.at(-1);
      if (!lastWorn) {
        return true;
      }

      // Check if last worn date is before threshold
      return new Date(lastWorn) < thresholdDate;
    })
    .sort((a, b) => {
      // Sort by last worn date (oldest first)
      const dateA = a.wearHistory?.at(-1);
      const dateB = b.wearHistory?.at(-1);

      // Never worn items go last
      if (!dateA && !dateB) return 0;
      if (!dateA) return 1;
      if (!dateB) return -1;

      return new Date(dateA).getTime() - new Date(dateB).getTime();
    });
}

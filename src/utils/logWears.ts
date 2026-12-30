import type { WardrobeItem } from '../types/wardrobe';
import { incrementWearCount, removeWearByDate } from './storageCommands';
import { showError, showToast } from './toast';

/** Logs today's wear for several items at once, with undo. Returns whether it worked. */
export async function logWears(
  items: WardrobeItem[],
  revalidate: () => void,
  label?: string,
): Promise<boolean> {
  const wornAt = new Date();
  const results = await Promise.allSettled(
    items.map((item) => incrementWearCount(item.id, wornAt)),
  );
  const logged = items.filter((_, i) => results[i]?.status === 'fulfilled');
  revalidate();

  if (logged.length < items.length) {
    showError('Could not log every item. Please try again.');
  }
  if (logged.length === 0) return false;

  showToast({
    title: label ?? `Logged ${logged.length} ${logged.length === 1 ? 'item' : 'items'} as worn`,
    onUndo: async () => {
      await Promise.all(logged.map((item) => removeWearByDate(item.id, wornAt)));
      revalidate();
    },
  });
  return logged.length === items.length;
}

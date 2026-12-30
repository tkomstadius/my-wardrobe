import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isToday,
  startOfMonth,
} from 'date-fns';
import { useMemo } from 'react';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { useLoaderData, useSearchParams } from 'react-router';
import { ItemGrid, ItemTile } from '../components/items/ItemTile';
import { OutfitCard, OutfitGrid } from '../components/outfits/OutfitCard';
import { cx, Header, IconButton, ui } from '../components/ui';
import type { WardrobeItem } from '../types/wardrobe';
import { loadItems, loadOutfits } from '../utils/storageCommands';
import styles from './CalendarPage.module.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export async function loader() {
  // Archived items stay in the history of the days they were worn
  const [items, outfits] = await Promise.all([loadItems(true), loadOutfits()]);
  return { items, outfits };
}

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function CalendarPage() {
  const { items, outfits } = useLoaderData<typeof loader>();
  // Month and day live in the URL so coming back from an item returns to them
  const [params, setParams] = useSearchParams();
  const selected = params.get('day');
  const month = startOfMonth(new Date(`${params.get('month') ?? dayKey(new Date())}T12:00`));

  const set = (next: { month: Date; day?: string }) =>
    setParams(
      { month: dayKey(next.month), ...(next.day ? { day: next.day } : {}) },
      { replace: true, preventScrollReset: true },
    );

  const wornOn = useMemo(() => {
    const map = new Map<string, WardrobeItem[]>();
    for (const item of items) {
      for (const key of new Set(item.wearHistory.map(dayKey))) {
        map.set(key, [...(map.get(key) ?? []), item]);
      }
    }
    return map;
  }, [items]);

  const days = eachDayOfInterval({ start: month, end: endOfMonth(month) });
  const blanks = (getDay(month) + 6) % 7;
  const dayItems = selected ? (wornOn.get(selected) ?? []) : [];
  const dayOutfits = outfits.filter((o) => dayKey(o.createdAt) === selected);

  return (
    <div className={ui.page}>
      <Header title="Calendar" back="/" />

      <div className={styles.monthBar}>
        <IconButton label="Previous month" onClick={() => set({ month: addMonths(month, -1) })}>
          <LuChevronLeft />
        </IconButton>
        <h2>{format(month, 'MMMM yyyy')}</h2>
        <IconButton label="Next month" onClick={() => set({ month: addMonths(month, 1) })}>
          <LuChevronRight />
        </IconButton>
      </div>

      <div className={styles.grid}>
        {WEEKDAYS.map((day) => (
          <span key={day} className={styles.weekday}>
            {day}
          </span>
        ))}
        {WEEKDAYS.slice(0, blanks).map((day) => (
          <span key={`blank-${day}`} />
        ))}
        {days.map((day) => {
          const key = dayKey(day);
          const worn = wornOn.has(key) || outfits.some((o) => dayKey(o.createdAt) === key);
          return (
            <button
              key={key}
              type="button"
              className={cx(styles.day, worn && styles.worn, isToday(day) && styles.today)}
              aria-label={`${format(day, 'd MMMM')}${worn ? ', has entries' : ''}`}
              aria-pressed={selected === key}
              onClick={() => set({ month, day: selected === key ? undefined : key })}
            >
              {format(day, 'd')}
              {worn && <span className={styles.dot} />}
            </button>
          );
        })}
      </div>

      {selected && (
        <section className={ui.page}>
          <h2>{format(new Date(`${selected}T12:00`), 'EEEE d MMMM')}</h2>
          {dayItems.length === 0 && dayOutfits.length === 0 && (
            <p className={ui.muted}>Nothing logged this day.</p>
          )}
          {dayItems.length > 0 && (
            <ItemGrid>
              {dayItems.map((item) => (
                <ItemTile key={item.id} item={item} />
              ))}
            </ItemGrid>
          )}
          {dayOutfits.length > 0 && (
            <>
              <h3>Outfits</h3>
              <OutfitGrid>
                {dayOutfits.map((outfit) => (
                  <OutfitCard key={outfit.id} outfit={outfit} items={items} />
                ))}
              </OutfitGrid>
            </>
          )}
        </section>
      )}
    </div>
  );
}

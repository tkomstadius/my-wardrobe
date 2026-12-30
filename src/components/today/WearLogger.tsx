import { useMemo, useState } from 'react';
import {
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuCircleCheck,
  LuPlus,
  LuSearch,
} from 'react-icons/lu';
import { Link, useRevalidator } from 'react-router';
import type { WardrobeItem } from '../../types/wardrobe';
import { CATEGORIES } from '../../utils/categories';
import { THIS_WEEK_DAYS } from '../../utils/config';
import { formatLastWorn, getDaysAgo } from '../../utils/dateFormatter';
import { EMPTY_FILTERS } from '../../utils/itemFilters';
import { itemTitle } from '../../utils/itemText';
import { logWears } from '../../utils/logWears';
import { getItemsWornToday, getRecentlyWornItems, isWornToday } from '../../utils/wardrobeFilters';
import { type CategoryChoice, ItemBrowser } from '../items/ItemBrowser';
import { ItemGrid, ItemTile } from '../items/ItemTile';
import { Button, cx, ui } from '../ui';
import { Sheet } from '../ui/Sheet';
import styles from './today.module.css';

export function WearLogger({
  items,
  secondaryAction,
}: {
  items: WardrobeItem[];
  secondaryAction: React.ReactNode;
}) {
  const revalidator = useRevalidator();
  const todayItems = useMemo(() => getItemsWornToday(items), [items]);
  // Folded once something is logged; `null` means the user hasn't chosen either way
  const [openChoice, setOpenChoice] = useState<boolean | null>(null);
  const open = openChoice ?? todayItems.length === 0;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [isLogging, setIsLogging] = useState(false);

  // This week's pieces plus anything picked from search, kept in category order
  const choices = useMemo(() => {
    const recent = getRecentlyWornItems(items, getDaysAgo(THIS_WEEK_DAYS));
    const recentIds = new Set(recent.map((item) => item.id));
    const added = addedIds
      .filter((id) => !recentIds.has(id))
      .flatMap((id) => items.find((item) => item.id === id) ?? []);
    const order = CATEGORIES.map((category) => category.id);
    return [...added, ...recent]
      .filter((item) => !isWornToday(item))
      .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  }, [items, addedIds]);

  const toggle = (item: WardrobeItem) => {
    if (isWornToday(item)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(item.id)) next.add(item.id);
      return next;
    });
  };

  const toggleFromSearch = (item: WardrobeItem) => {
    setAddedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    toggle(item);
  };

  const handleLog = async () => {
    const chosen = items.filter((item) => selectedIds.has(item.id));
    setIsLogging(true);
    const ok = await logWears(chosen, () => revalidator.revalidate());
    if (ok) {
      setSelectedIds(new Set());
      setAddedIds([]);
      setOpenChoice(null);
      window.scrollTo({ top: 0 });
    }
    setIsLogging(false);
  };

  const count = selectedIds.size;

  return (
    <>
      {todayItems.length > 0 && (
        <section className={cx(ui.card, styles.logged)}>
          <span className={cx(ui.sticker, styles.sticker)}>Nice fit!</span>
          <button
            type="button"
            className={styles.loggedToggle}
            onClick={() => setOpenChoice(!open)}
            aria-expanded={open}
          >
            <h2>
              <LuCircleCheck aria-hidden />
              {todayItems.length} {todayItems.length === 1 ? 'item' : 'items'} logged
            </h2>
            {open ? <LuChevronUp aria-hidden /> : <LuChevronDown aria-hidden />}
          </button>
          <div className={styles.thumbs}>
            {todayItems.map((item) => (
              <Link key={item.id} to={`/item/${item.id}`} aria-label={itemTitle(item)}>
                <img src={item.imageUrl} alt="" />
              </Link>
            ))}
            <button type="button" onClick={() => setOpenChoice(true)} aria-label="Log more">
              <LuPlus />
            </button>
          </div>
        </section>
      )}

      {open && (
        <section className={styles.group}>
          <h2 className={ui.label}>
            {choices.length > 0
              ? 'What are you wearing? From this week'
              : 'Nothing else from this week. Search for what you have on.'}
          </h2>
          <ItemGrid>
            {choices.map((item) => (
              <ItemTile
                key={item.id}
                item={item}
                sub={formatLastWorn(item.wearHistory)}
                selected={selectedIds.has(item.id)}
                onToggle={toggle}
              />
            ))}
          </ItemGrid>
        </section>
      )}

      <div className={styles.actions}>
        <Button variant="secondary" onClick={() => setSearching(true)}>
          <LuSearch />
          Search
        </Button>
        {secondaryAction}
      </div>

      {count > 0 && (
        <div className={ui.stickyBar}>
          <Button onClick={handleLog} disabled={isLogging}>
            <LuCheck />
            {isLogging ? 'Logging…' : `Log ${count} ${count === 1 ? 'item' : 'items'} as worn`}
          </Button>
        </div>
      )}

      <SearchSheet
        open={searching}
        onOpenChange={setSearching}
        items={items}
        selectedIds={selectedIds}
        onToggle={toggleFromSearch}
      />
    </>
  );
}

interface SearchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: WardrobeItem[];
  selectedIds: Set<string>;
  onToggle: (item: WardrobeItem) => void;
}

function SearchSheet({ open, onOpenChange, items, selectedIds, onToggle }: SearchSheetProps) {
  const [category, setCategory] = useState<CategoryChoice>('all');
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Find an item"
      footer={
        <Button onClick={() => onOpenChange(false)}>
          Done{selectedIds.size > 0 && ` · ${selectedIds.size} picked`}
        </Button>
      }
    >
      <ItemBrowser
        items={items}
        category={category}
        onCategoryChange={setCategory}
        filters={filters}
        onFiltersChange={setFilters}
      >
        {(results) =>
          results.length === 0 ? (
            <p className={ui.muted}>Nothing matches.</p>
          ) : (
            <ItemGrid>
              {/* Capped so a broad list doesn't load hundreds of photos at once */}
              {results.slice(0, 60).map((item) => (
                <ItemTile
                  key={item.id}
                  item={item}
                  selected={selectedIds.has(item.id)}
                  disabled={isWornToday(item)}
                  onToggle={onToggle}
                />
              ))}
            </ItemGrid>
          )
        }
      </ItemBrowser>
    </Sheet>
  );
}

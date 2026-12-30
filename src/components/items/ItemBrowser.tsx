import { useMemo, useState } from 'react';
import { LuSearch, LuSlidersHorizontal, LuX } from 'react-icons/lu';
import type { ItemCategory, WardrobeItem } from '../../types/wardrobe';
import { CATEGORIES } from '../../utils/categories';
import {
  EMPTY_FILTERS,
  filterItems,
  filterValueLabel,
  type ItemFilters,
  itemColor,
  MULTI_KEYS,
  type MultiKey,
  SORTS,
  type SortKey,
  TAGS,
  WEAR,
} from '../../utils/itemFilters';
import { Button, Chip, cx, ui } from '../ui';
import { Sheet } from '../ui/Sheet';
import styles from './items.module.css';

export type CategoryChoice = ItemCategory | 'all';

interface ItemBrowserProps {
  items: WardrobeItem[];
  category: CategoryChoice;
  onCategoryChange: (category: CategoryChoice) => void;
  filters: ItemFilters;
  onFiltersChange: (filters: ItemFilters) => void;
  /** Hides the archived switch where archived items can't be picked */
  allowArchived?: boolean;
  children: (results: WardrobeItem[], total: number) => React.ReactNode;
}

/** The one search, category and filter control used everywhere items are listed or picked */
export function ItemBrowser({
  items,
  category,
  onCategoryChange,
  filters,
  onFiltersChange,
  allowArchived,
  children,
}: ItemBrowserProps) {
  const [open, setOpen] = useState(false);
  const inCategory = useMemo(
    () => (category === 'all' ? items : items.filter((item) => item.category === category)),
    [items, category],
  );
  const results = useMemo(() => filterItems(inCategory, filters), [inCategory, filters]);
  const total = inCategory.filter((i) => Boolean(i.archivedAt) === filters.archived).length;

  const active = MULTI_KEYS.flatMap((key) => filters[key].map((value) => ({ key, value })));
  const activeCount = active.length + (filters.archived ? 1 : 0);

  const set = (patch: Partial<ItemFilters>) => onFiltersChange({ ...filters, ...patch });
  const toggle = (key: MultiKey, value: string) =>
    set({
      [key]: filters[key].includes(value)
        ? filters[key].filter((v) => v !== value)
        : [...filters[key], value],
    });
  const reset = () => onFiltersChange({ ...EMPTY_FILTERS, search: filters.search });

  const categoryTitle = CATEGORIES.find((c) => c.id === category)?.title.toLowerCase();

  return (
    <>
      <div className={styles.searchRow}>
        <div className={styles.search}>
          <LuSearch aria-hidden />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder={categoryTitle ? `Search ${categoryTitle}` : 'Search everything'}
            aria-label="Search items"
            enterKeyHint="search"
          />
          {filters.search && (
            <button type="button" onClick={() => set({ search: '' })} aria-label="Clear search">
              <LuX />
            </button>
          )}
        </div>
        <button
          type="button"
          className={cx(styles.filterButton, activeCount > 0 && styles.active)}
          onClick={() => setOpen(true)}
          aria-label={`Filter and sort${activeCount ? `, ${activeCount} active` : ''}`}
        >
          <LuSlidersHorizontal />
          {activeCount > 0 && <span>{activeCount}</span>}
        </button>
      </div>

      <div className={ui.chipRow}>
        <Chip
          pressed={category === 'all'}
          onClick={() => {
            onCategoryChange('all');
          }}
        >
          All
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} pressed={category === c.id} onClick={() => onCategoryChange(c.id)}>
            {c.title}
          </Chip>
        ))}
      </div>

      {activeCount > 0 && (
        <div className={ui.chips}>
          {filters.archived && (
            <Chip onClick={() => set({ archived: false })}>
              Archived <LuX aria-label="remove" />
            </Chip>
          )}
          {active.map(({ key, value }) => (
            <Chip key={`${key}-${value}`} onClick={() => toggle(key, value)}>
              {filterValueLabel(key, value)} <LuX aria-label="remove" />
            </Chip>
          ))}
          <Button variant="ghost" onClick={reset}>
            Clear
          </Button>
        </div>
      )}

      {children(results, total)}

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Filter and sort"
        footer={
          <>
            <Button variant="secondary" onClick={reset}>
              Reset
            </Button>
            <Button onClick={() => setOpen(false)}>
              Show {results.length} {results.length === 1 ? 'item' : 'items'}
            </Button>
          </>
        }
      >
        <FilterGroup label="Sort by">
          {(Object.keys(SORTS) as SortKey[]).map((sort) => (
            <Chip key={sort} pressed={filters.sort === sort} onClick={() => set({ sort })}>
              {SORTS[sort]}
            </Chip>
          ))}
        </FilterGroup>
        {MULTI_KEYS.map((key) => (
          <MultiGroup
            key={key}
            filterKey={key}
            items={inCategory.filter((i) => Boolean(i.archivedAt) === filters.archived)}
            selected={filters[key]}
            onToggle={toggle}
            showType={category !== 'all'}
          />
        ))}
        {allowArchived && (
          <FilterGroup label="Status">
            <Chip pressed={!filters.archived} onClick={() => set({ archived: false })}>
              In wardrobe
            </Chip>
            <Chip pressed={filters.archived} onClick={() => set({ archived: true })}>
              Archived
            </Chip>
          </FilterGroup>
        )}
      </Sheet>
    </>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.group}>
      <h3 className={ui.label}>{label}</h3>
      <div className={ui.chips}>{children}</div>
    </div>
  );
}

const GROUP_LABELS: Record<MultiKey, string> = {
  type: 'Type',
  color: 'Color',
  tag: 'Tags',
  wear: 'Wear',
  brand: 'Brand',
};

interface MultiGroupProps {
  filterKey: MultiKey;
  items: WardrobeItem[];
  selected: string[];
  onToggle: (key: MultiKey, value: string) => void;
  showType: boolean;
}

function MultiGroup({ filterKey, items, selected, onToggle, showType }: MultiGroupProps) {
  if (filterKey === 'type' && !showType && selected.length === 0) return null;

  const values =
    filterKey === 'tag'
      ? Object.keys(TAGS)
      : filterKey === 'wear'
        ? Object.keys(WEAR)
        : [
            ...new Set(
              [
                ...items.map((i) =>
                  filterKey === 'type'
                    ? i.subCategory
                    : filterKey === 'brand'
                      ? i.brand
                      : itemColor(i),
                ),
                // Keep picked values visible so they can be unpicked
                ...selected,
              ].filter((v): v is string => Boolean(v)),
            ),
          ].sort();

  if (values.length === 0) return null;

  return (
    <FilterGroup label={GROUP_LABELS[filterKey]}>
      {values.map((value) => (
        <Chip
          key={value}
          pressed={selected.includes(value)}
          onClick={() => onToggle(filterKey, value)}
        >
          {filterValueLabel(filterKey, value)}
        </Chip>
      ))}
    </FilterGroup>
  );
}

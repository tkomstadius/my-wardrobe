import type { WardrobeItem } from '../types/wardrobe';
import { NEGLECTED_ITEMS_THRESHOLD_DAYS } from './config';
import { getDaysAgo, getLastWornDate } from './dateFormatter';

export const SORTS = {
  newest: 'Newest',
  most: 'Most worn',
  least: 'Least worn',
  cpw: 'Cost per wear',
} as const;
export type SortKey = keyof typeof SORTS;

export const TAGS = {
  thrifted: { label: 'Thrifted', test: (i: WardrobeItem) => Boolean(i.isSecondHand) },
  handmade: { label: 'Handmade', test: (i: WardrobeItem) => Boolean(i.isHandmade) },
  dog: { label: 'Dog casual', test: (i: WardrobeItem) => Boolean(i.isDogCasual) },
} as const;

export const WEAR = {
  neglected: {
    label: `Not worn ${NEGLECTED_ITEMS_THRESHOLD_DAYS} days`,
    test: (i: WardrobeItem) => {
      const last = getLastWornDate(i.wearHistory);
      return !last || last < getDaysAgo(NEGLECTED_ITEMS_THRESHOLD_DAYS);
    },
  },
  never: { label: 'Never worn', test: (i: WardrobeItem) => i.wearCount === 0 },
} as const;

/** Filter groups where several values can be picked. Each maps to a repeatable URL parameter. */
export const MULTI_KEYS = ['type', 'color', 'tag', 'wear', 'brand'] as const;
export type MultiKey = (typeof MULTI_KEYS)[number];

export interface ItemFilters extends Record<MultiKey, string[]> {
  search: string;
  sort: SortKey;
  archived: boolean;
}

export const EMPTY_FILTERS: ItemFilters = {
  search: '',
  sort: 'newest',
  archived: false,
  type: [],
  color: [],
  tag: [],
  wear: [],
  brand: [],
};

export function itemColor(item: WardrobeItem): string | undefined {
  const color = item.metadata?.color;
  return typeof color === 'string' && color.trim()
    ? color.trim().charAt(0).toUpperCase() + color.trim().slice(1).toLowerCase()
    : undefined;
}

function matchesSearch(item: WardrobeItem, search: string): boolean {
  if (!search.trim()) return true;
  const text = [
    item.category,
    item.subCategory,
    item.brand,
    item.notes,
    item.description,
    ...Object.values(item.metadata ?? {}).filter((value) => typeof value === 'string'),
    item.isSecondHand ? 'thrifted secondhand' : '',
    item.isDogCasual ? 'casual dogcasual' : '',
    item.isHandmade ? 'handmade' : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((keyword) => text.includes(keyword));
}

/** Values within a group widen the result (OR); different groups narrow it (AND). */
export function filterItems(items: WardrobeItem[], filters: ItemFilters): WardrobeItem[] {
  const any = <T>(selected: T[], test: (value: T) => boolean) =>
    selected.length === 0 || selected.some(test);

  const result = items.filter(
    (item) =>
      Boolean(item.archivedAt) === filters.archived &&
      any(filters.type, (type) => item.subCategory === type) &&
      any(filters.color, (color) => itemColor(item) === color) &&
      any(filters.brand, (brand) => item.brand === brand) &&
      any(filters.tag, (tag) => TAGS[tag as keyof typeof TAGS]?.test(item) ?? false) &&
      any(filters.wear, (wear) => WEAR[wear as keyof typeof WEAR]?.test(item) ?? false) &&
      matchesSearch(item, filters.search),
  );

  const newest = (a: WardrobeItem, b: WardrobeItem) =>
    b.createdAt.getTime() - a.createdAt.getTime();
  const cpw = (i: WardrobeItem) =>
    i.price !== undefined && i.wearCount > 0 ? i.price / i.wearCount : Number.POSITIVE_INFINITY;

  return result.sort((a, b) => {
    if (filters.sort === 'most') return b.wearCount - a.wearCount || newest(a, b);
    if (filters.sort === 'least') return a.wearCount - b.wearCount || newest(a, b);
    if (filters.sort === 'cpw') return (cpw(a) === cpw(b) ? 0 : cpw(a) - cpw(b)) || newest(a, b);
    return newest(a, b);
  });
}

export function filtersFromParams(params: URLSearchParams): ItemFilters {
  const sort = params.get('sort');
  return {
    search: params.get('q') ?? '',
    sort: sort && sort in SORTS ? (sort as SortKey) : 'newest',
    archived: params.get('status') === 'archived',
    type: params.getAll('type'),
    color: params.getAll('color'),
    tag: params.getAll('tag'),
    wear: params.getAll('wear'),
    brand: params.getAll('brand'),
  };
}

export function filtersToParams(filters: ItemFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set('q', filters.search);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.archived) params.set('status', 'archived');
  for (const key of MULTI_KEYS) {
    for (const value of filters[key]) params.append(key, value);
  }
  return params;
}

export function filterValueLabel(key: MultiKey, value: string): string {
  if (key === 'tag') return TAGS[value as keyof typeof TAGS]?.label ?? value;
  if (key === 'wear') return WEAR[value as keyof typeof WEAR]?.label ?? value;
  return value;
}

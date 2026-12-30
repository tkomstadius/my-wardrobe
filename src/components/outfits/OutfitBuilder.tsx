import { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { Form, useNavigation } from 'react-router';
import type { Outfit, OutfitRating } from '../../types/outfit';
import type { WardrobeItem } from '../../types/wardrobe';
import { CATEGORIES } from '../../utils/categories';
import { formatDate, normalizeToNoon } from '../../utils/dateFormatter';
import { EMPTY_FILTERS } from '../../utils/itemFilters';
import { itemTitle } from '../../utils/itemText';
import { RATINGS } from '../../utils/outfitText';
import { ImagePicker } from '../items/ImagePicker';
import { type CategoryChoice, ItemBrowser } from '../items/ItemBrowser';
import formStyles from '../items/ItemForm.module.css';
import { ItemGrid, ItemTile } from '../items/ItemTile';
import { Button, Chip, Field, ui } from '../ui';
import styles from './outfits.module.css';

const SLOTS = ['tops', 'bottoms', 'shoes', 'outerwear'] as const;

export function readOutfitForm(data: FormData) {
  const rating = data.get('rating') as string;
  const date = data.get('createdDate') as string;
  return {
    imageUrl: (data.get('imageUrl') as string | null) ?? '',
    createdAt: date ? normalizeToNoon(date) : new Date(),
    notes: ((data.get('notes') as string | null) ?? '').trim() || undefined,
    rating: rating ? (Number(rating) as OutfitRating) : undefined,
    itemIds: JSON.parse((data.get('itemIds') as string) || '[]') as string[],
  };
}

interface OutfitBuilderProps {
  items: WardrobeItem[];
  outfit?: Outfit;
  submitLabel: string;
  error?: string;
}

export function OutfitBuilder({ items, outfit, submitLabel, error }: OutfitBuilderProps) {
  const busy = useNavigation().state !== 'idle';
  const [selected, setSelected] = useState<string[]>(outfit?.itemIds ?? []);
  const [category, setCategory] = useState<CategoryChoice>('all');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [rating, setRating] = useState(outfit?.rating);

  const chosen = selected.flatMap((id) => items.find((i) => i.id === id) ?? []);
  // Archived items only show if this outfit already has them
  const pickable = items.filter((i) => !i.archivedAt || outfit?.itemIds.includes(i.id));
  const toggle = (item: WardrobeItem) =>
    setSelected((ids) =>
      ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id],
    );

  return (
    <Form method="post" replace className={formStyles.form}>
      <div className={styles.board}>
        {chosen.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.slot}
            onClick={() => toggle(item)}
            aria-label={`Remove ${itemTitle(item)}`}
          >
            <img src={item.imageUrl} alt="" />
            <span>Remove</span>
          </button>
        ))}
        {SLOTS.filter((slot) => !chosen.some((i) => i.category === slot)).map((slot) => (
          <button
            key={slot}
            type="button"
            className={styles.slot}
            onClick={() => setCategory(slot)}
          >
            <i className={styles.slotEmpty}>
              <LuPlus />
            </i>
            <span>{CATEGORIES.find((c) => c.id === slot)?.title}</span>
          </button>
        ))}
      </div>

      <ItemBrowser
        items={pickable}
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
              {results.map((item) => (
                <ItemTile
                  key={item.id}
                  item={item}
                  selected={selected.includes(item.id)}
                  onToggle={toggle}
                />
              ))}
            </ItemGrid>
          )
        }
      </ItemBrowser>

      <details className={formStyles.details} open={Boolean(outfit)}>
        <summary>Photo, note and rating</summary>
        <div>
          <ImagePicker originalImageUrl={outfit?.photo} />
          <Field label="Name or note">
            <textarea
              className={ui.input}
              name="notes"
              rows={2}
              defaultValue={outfit?.notes}
              placeholder="e.g. Office Friday"
            />
          </Field>
          <Field label="Date">
            <input
              className={ui.input}
              type="date"
              name="createdDate"
              defaultValue={formatDate(outfit?.createdAt ?? new Date())}
            />
          </Field>
          <div className={ui.chips}>
            {RATINGS.map((r) => (
              <Chip
                key={r.value}
                pressed={rating === r.value}
                onClick={() => setRating(rating === r.value ? undefined : r.value)}
              >
                {r.emoji} {r.label}
              </Chip>
            ))}
          </div>
        </div>
      </details>
      <input type="hidden" name="rating" value={rating ?? ''} />
      <input type="hidden" name="itemIds" value={JSON.stringify(selected)} />

      {error && (
        <p className={ui.error} role="alert">
          {error}
        </p>
      )}

      <div className={ui.stickyBar}>
        <Button type="submit" disabled={busy || selected.length === 0}>
          {busy
            ? 'Saving…'
            : selected.length === 0
              ? 'Pick some items'
              : `${submitLabel} · ${selected.length} ${selected.length === 1 ? 'item' : 'items'}`}
        </Button>
      </div>
    </Form>
  );
}

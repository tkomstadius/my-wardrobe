import { useState } from 'react';
import { Form, useNavigation } from 'react-router';
import type { OutfitRating } from '../../types/outfit';
import type { ItemCategory, NewWardrobeItem, WardrobeItem } from '../../types/wardrobe';
import { CATEGORIES, getSubCategoriesForCategory } from '../../utils/categories';
import { formatDate } from '../../utils/dateFormatter';
import { RATINGS } from '../../utils/outfitText';
import { Button, Chip, ChoiceChip, Field, ui } from '../ui';
import { ImagePicker } from './ImagePicker';
import styles from './ItemForm.module.css';

const text = (data: FormData, name: string) => ((data.get(name) as string | null) ?? '').trim();

/** Accepts "499", "499,50" and "1 299" */
const number = (value: string) => {
  const parsed = Number.parseFloat(value.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Reads the fields this form owns. `imageUrl` is still a data URL when the photo is new. */
export function readItemForm(data: FormData): NewWardrobeItem {
  const rating = text(data, 'rating');
  const purchaseDate = text(data, 'purchaseDate');
  return {
    imageUrl: text(data, 'imageUrl'),
    category: text(data, 'category') as ItemCategory,
    subCategory: text(data, 'subCategory') || undefined,
    brand: text(data, 'brand') || undefined,
    notes: text(data, 'notes') || undefined,
    price: number(text(data, 'price')),
    purchaseDate: purchaseDate ? new Date(purchaseDate) : undefined,
    initialWearCount: Math.max(0, Math.round(number(text(data, 'initialWearCount')) ?? 0)),
    isSecondHand: data.has('isSecondHand'),
    isDogCasual: data.has('isDogCasual'),
    isHandmade: data.has('isHandmade'),
    rating: rating ? (Number(rating) as OutfitRating) : undefined,
  };
}

interface ItemFormProps {
  item?: WardrobeItem;
  brands: string[];
  error?: string;
  submitLabel: string;
  children?: React.ReactNode;
}

export function ItemForm({ item, brands, error, submitLabel, children }: ItemFormProps) {
  const busy = useNavigation().state !== 'idle';
  const [category, setCategory] = useState<ItemCategory | undefined>(
    CATEGORIES.some((c) => c.id === item?.category) ? item?.category : undefined,
  );
  const [subCategory, setSubCategory] = useState(item?.subCategory ?? '');
  const [rating, setRating] = useState(item?.rating);

  return (
    <Form method="post" replace className={styles.form}>
      <ImagePicker originalImageUrl={item?.imageUrl} />

      <fieldset className={ui.field}>
        <legend className={ui.label}>Category *</legend>
        <div className={ui.chips}>
          {CATEGORIES.map((c) => (
            <ChoiceChip
              key={c.id}
              name="category"
              value={c.id}
              checked={category === c.id}
              onChange={() => {
                setCategory(c.id);
                setSubCategory('');
              }}
            >
              {c.title}
            </ChoiceChip>
          ))}
        </div>
      </fieldset>

      {category && (
        <fieldset className={ui.field}>
          <legend className={ui.label}>Type</legend>
          <div className={ui.chips}>
            {getSubCategoriesForCategory(category).map((type) => (
              <Chip
                key={type}
                pressed={subCategory === type}
                onClick={() => setSubCategory(subCategory === type ? '' : type)}
              >
                {type}
              </Chip>
            ))}
          </div>
          <input type="hidden" name="subCategory" value={subCategory} />
        </fieldset>
      )}

      <Field label="Brand">
        <input
          className={ui.input}
          name="brand"
          list="brands"
          defaultValue={item?.brand}
          placeholder="e.g. Ganni, Hope"
          autoComplete="off"
        />
      </Field>
      <datalist id="brands">
        {brands.map((brand) => (
          <option key={brand} value={brand} />
        ))}
      </datalist>

      <div className={styles.row}>
        <Field label="Price (kr)">
          <input
            className={ui.input}
            name="price"
            inputMode="decimal"
            defaultValue={item?.price}
            placeholder="499"
          />
        </Field>
        <Field label="Worn before adding">
          <input
            className={ui.input}
            name="initialWearCount"
            type="number"
            inputMode="numeric"
            min="0"
            defaultValue={item?.initialWearCount || ''}
            placeholder="0"
          />
        </Field>
      </div>

      <Field label="Purchase date">
        <input
          className={ui.input}
          name="purchaseDate"
          type="date"
          defaultValue={formatDate(item?.purchaseDate)}
        />
      </Field>

      <Field label="Notes">
        <textarea
          className={ui.input}
          name="notes"
          rows={2}
          defaultValue={item?.notes}
          placeholder="e.g. favourite jeans, scratched"
        />
      </Field>

      <fieldset className={ui.field}>
        <legend className={ui.label}>Tags</legend>
        <div className={ui.chips}>
          <ChoiceChip type="checkbox" name="isSecondHand" defaultChecked={item?.isSecondHand}>
            Thrifted
          </ChoiceChip>
          <ChoiceChip type="checkbox" name="isHandmade" defaultChecked={item?.isHandmade}>
            Handmade
          </ChoiceChip>
          <ChoiceChip type="checkbox" name="isDogCasual" defaultChecked={item?.isDogCasual}>
            Dog casual
          </ChoiceChip>
        </div>
      </fieldset>

      <fieldset className={ui.field}>
        <legend className={ui.label}>Rating</legend>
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
        <input type="hidden" name="rating" value={rating ?? ''} />
      </fieldset>

      {children}

      {error && (
        <p className={ui.error} role="alert">
          {error}
        </p>
      )}

      <div className={ui.stickyBar}>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </Form>
  );
}

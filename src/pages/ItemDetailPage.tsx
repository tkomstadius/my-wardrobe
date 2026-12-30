import { useState } from 'react';
import { LuArchive, LuCalendarPlus, LuCheck, LuPencil, LuTrash2, LuX } from 'react-icons/lu';
import {
  type LoaderFunctionArgs,
  useLoaderData,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from 'react-router';
import { ItemGrid, ItemTile } from '../components/items/ItemTile';
import { OutfitCard, OutfitGrid } from '../components/outfits/OutfitCard';
import { Button, Chip, cx, EmptyState, Field, Header, IconLink, ui } from '../components/ui';
import { ConfirmSheet, Sheet } from '../components/ui/Sheet';
import { useProcessingStatus } from '../hooks/useProcessingStatus';
import type { ArchiveReason, WardrobeItem } from '../types/wardrobe';
import {
  isProcessingStale,
  triggerEmbeddingRegeneration,
  triggerItemProcessing,
} from '../utils/aiProcessing';
import { CATEGORY_TITLES } from '../utils/categories';
import {
  formatDate,
  formatDateDisplay,
  formatItemAge,
  formatLastWorn,
  normalizeToNoon,
} from '../utils/dateFormatter';
import { costPerWear, itemSticker, itemTitle } from '../utils/itemText';
import { logWears } from '../utils/logWears';
import { RATINGS } from '../utils/outfitText';
import {
  archiveItem,
  getItemStoragePath,
  getOutfitsWithItemId,
  loadItems,
  logWearOnDate,
  removeItem,
  removeWearByDate,
  unarchiveItem,
} from '../utils/storageCommands';
import { showError, showToast } from '../utils/toast';
import { isWornToday } from '../utils/wardrobeFilters';
import styles from './ItemDetailPage.module.css';

const REASONS: Record<ArchiveReason, string> = {
  donated: 'Donated',
  sold: 'Sold',
  thrown_away: 'Thrown away',
};

export async function loader({ params }: LoaderFunctionArgs) {
  const [items, outfits] = await Promise.all([
    loadItems(true),
    getOutfitsWithItemId(params.id ?? ''),
  ]);
  return { items, outfits, item: items.find((i) => i.id === params.id) ?? null };
}

const sentence = (key: string) => {
  const spaced = key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export function ItemDetailPage() {
  const { item, items, outfits } = useLoaderData<typeof loader>();
  if (!item) {
    return (
      <div className={ui.page}>
        <Header title="Not found" back="/items" />
        <EmptyState title="Item not found" />
      </div>
    );
  }
  // Keyed so state like "show all wears" doesn't carry over between items
  return <ItemDetail key={item.id} item={item} items={items} outfits={outfits} />;
}

function ItemDetail({
  item,
  items,
  outfits,
}: {
  item: WardrobeItem;
  items: WardrobeItem[];
  outfits: Awaited<ReturnType<typeof getOutfitsWithItemId>>;
}) {
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const revalidate = () => revalidator.revalidate();
  const [searchParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [showAllWears, setShowAllWears] = useState(false);
  // Forced after Retry, or on arrival from adding/editing, where processing was just triggered but
  // the loaded status may not show it yet.
  const [forceWatch, setForceWatch] = useState(
    () => searchParams.get('justAdded') === 'true' || searchParams.get('reprocessing') === 'true',
  );
  const polled = useProcessingStatus(item.id, item.processingStatus, { forceWatch });
  // A run that died mid-way stays 'pending'/'processing' forever — offer Retry
  const status = !forceWatch && isProcessingStale(item) ? 'failed' : polled;

  const retry = async () => {
    const path = await getItemStoragePath(item.id);
    if (!path) return showError('Could not retry. The photo is missing.');
    setForceWatch(true);
    // With an analysis in place, what failed was re-embedding an edited description
    if (item.description && item.metadata) {
      triggerEmbeddingRegeneration(item.id, item.description);
    } else {
      triggerItemProcessing(item.id, path);
    }
  };

  /** Runs a change, reporting failure instead of leaving the button stuck */
  const run = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(failure, error);
      showError(failure);
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    run(async () => {
      await removeItem(item.id);
      navigate('/items', { replace: true });
    }, 'Could not delete item. Please try again.');

  const archive = (reason: ArchiveReason, notes: string) =>
    run(async () => {
      await archiveItem(item.id, reason, notes || undefined);
      navigate('/items', { replace: true });
      showToast({
        title: `Archived ${itemTitle(item)}`,
        onUndo: async () => {
          await unarchiveItem(item.id);
          revalidate();
        },
      });
    }, 'Could not archive item. Please try again.');

  const removeWear = (date: Date) =>
    run(async () => {
      await removeWearByDate(item.id, date);
      revalidate();
      showToast({
        title: `Removed wear from ${formatDateDisplay(date)}`,
        onUndo: async () => {
          await logWearOnDate(item.id, date);
          revalidate();
        },
      });
    }, 'Could not remove wear. Please try again.');

  const cpw = costPerWear(item);
  const sticker = itemSticker(item);
  const wornToday = isWornToday(item);
  const wears = [...item.wearHistory].reverse();
  const rating = RATINGS.find((r) => r.value === item.rating);

  // Items that have shared an outfit with this one
  const companionIds = new Set(outfits.flatMap((o) => o.itemIds));
  companionIds.delete(item.id);
  const companions = items.filter((i) => companionIds.has(i.id) && !i.archivedAt).slice(0, 6);

  const facts: Array<[string, string]> = [
    ['Category', CATEGORY_TITLES[item.category]],
    ['Type', item.subCategory ?? ''],
    ['Brand', item.brand ?? ''],
    [
      'Bought',
      item.purchaseDate
        ? `${formatDateDisplay(item.purchaseDate)} (${formatItemAge(item.purchaseDate)})`
        : '',
    ],
    ['Price', item.price !== undefined ? `${item.price} kr` : ''],
    [
      'Tags',
      [
        item.isSecondHand && 'Thrifted',
        item.isHandmade && 'Handmade',
        item.isDogCasual && 'Dog casual',
      ]
        .filter(Boolean)
        .join(', '),
    ],
    ['Rating', rating ? `${rating.emoji} ${rating.label}` : ''],
    ['Notes', item.notes ?? ''],
  ];
  const metadata = Object.entries(item.metadata ?? {});

  return (
    <div className={ui.page}>
      <Header
        title={itemTitle(item)}
        back="/items"
        actions={
          <IconLink to={`/edit-item/${item.id}`} label="Edit item">
            <LuPencil />
          </IconLink>
        }
      />

      <div className={styles.photo}>
        <img src={item.imageUrl} alt={itemTitle(item)} />
        {sticker && <span className={cx(ui.sticker, styles.sticker)}>{sticker}</span>}
      </div>

      {(status === 'pending' || status === 'processing' || status === 'failed') && (
        <div className={styles.status} role="status">
          {status === 'failed'
            ? 'Analysis failed'
            : status === 'pending'
              ? 'Queued for analysis…'
              : 'Analyzing…'}
          {status === 'failed' && (
            <Button variant="ghost" onClick={retry}>
              Retry
            </Button>
          )}
        </div>
      )}

      {item.archivedAt && (
        <section className={ui.card}>
          <h2>Archived{item.archiveReason ? ` · ${REASONS[item.archiveReason]}` : ''}</h2>
          <p className={ui.muted}>
            {formatDateDisplay(item.archivedAt)}
            {item.archiveNotes && ` · “${item.archiveNotes}”`}
          </p>
          <Button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await unarchiveItem(item.id);
                revalidate();
              }, 'Could not unarchive item. Please try again.')
            }
          >
            Unarchive
          </Button>
        </section>
      )}

      <div className={styles.stats}>
        <div className={styles.stat}>
          <strong>{item.wearCount}×</strong>worn
        </div>
        <div className={styles.stat}>
          <strong>{cpw === null ? '–' : `${cpw.toFixed(0)} kr`}</strong>per wear
        </div>
        <div className={styles.stat}>
          <strong>{wears.length ? formatLastWorn(item.wearHistory) : 'Never'}</strong>last worn
        </div>
      </div>

      {!item.archivedAt && <LogDateSheet itemId={item.id} onLogged={revalidate} />}

      <dl className={styles.facts}>
        {facts
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>

      {companions.length > 0 && (
        <section className={styles.section}>
          <h2>Goes with</h2>
          <ItemGrid>
            {companions.map((other) => (
              <ItemTile key={other.id} item={other} />
            ))}
          </ItemGrid>
        </section>
      )}

      {outfits.length > 0 && (
        <section className={styles.section}>
          <h2>
            In {outfits.length} {outfits.length === 1 ? 'outfit' : 'outfits'}
          </h2>
          <OutfitGrid>
            {outfits.map((outfit) => (
              <OutfitCard key={outfit.id} outfit={outfit} items={items} />
            ))}
          </OutfitGrid>
        </section>
      )}

      {(item.description || metadata.length > 0) && (
        <section className={styles.section}>
          <h2>AI analysis</h2>
          {item.description && <p className={ui.muted}>{item.description}</p>}
          <dl className={styles.facts}>
            {metadata.map(([key, value]) => (
              <div key={key}>
                <dt>{sentence(key)}</dt>
                <dd>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {wears.length > 0 && (
        <section className={styles.section}>
          <h2>Wear history ({wears.length})</h2>
          <ul>
            {wears.slice(0, showAllWears ? undefined : 3).map((date, i) => (
              // Same timestamp can appear twice, so the position is part of the key
              // biome-ignore lint/suspicious/noArrayIndexKey: dates alone aren't unique
              <li key={`${date.getTime()}-${i}`} className={styles.wear}>
                <span>
                  {formatDateDisplay(date)}{' '}
                  <span className={ui.muted}>· {formatItemAge(date)}</span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removeWear(date)}
                  aria-label={`Remove wear from ${formatDateDisplay(date)}`}
                >
                  <LuX />
                </button>
              </li>
            ))}
          </ul>
          {wears.length > 3 && (
            <Button variant="ghost" onClick={() => setShowAllWears(!showAllWears)}>
              {showAllWears ? 'Show less' : `Show all ${wears.length}`}
            </Button>
          )}
        </section>
      )}

      <div className={styles.actions}>
        {!item.archivedAt && <ArchiveSheet busy={busy} onConfirm={archive} />}
        <ConfirmSheet
          title="Delete item"
          description="This permanently deletes the item and its history. It cannot be undone."
          confirmLabel="Delete item"
          busy={busy}
          onConfirm={remove}
          trigger={
            <Button variant="danger">
              <LuTrash2 /> Delete
            </Button>
          }
        />
      </div>

      {!item.archivedAt && (
        <div className={ui.stickyBar}>
          <Button
            disabled={wornToday || busy}
            onClick={async () => {
              setBusy(true);
              await logWears([item], revalidate, 'Logged as worn today');
              setBusy(false);
            }}
          >
            <LuCheck />
            {wornToday ? 'Worn today' : 'Wear today'}
          </Button>
        </div>
      )}
    </div>
  );
}

function LogDateSheet({ itemId, onLogged }: { itemId: string; onLogged: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');

  const save = async () => {
    try {
      const date = normalizeToNoon(value);
      await logWearOnDate(itemId, date);
      setOpen(false);
      setValue('');
      onLogged();
      showToast({
        title: `Logged wear on ${formatDateDisplay(date)}`,
        onUndo: async () => {
          await removeWearByDate(itemId, date);
          onLogged();
        },
      });
    } catch (error) {
      console.error('Failed to log wear:', error);
      showError('Could not log wear. Please try again.');
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Log another day"
      trigger={
        <Button variant="secondary">
          <LuCalendarPlus /> Log another day
        </Button>
      }
      footer={
        <Button onClick={save} disabled={!value}>
          Log wear
        </Button>
      }
    >
      <Field label="Date worn">
        <input
          className={ui.input}
          type="date"
          value={value}
          max={formatDate(new Date())}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
    </Sheet>
  );
}

function ArchiveSheet({
  busy,
  onConfirm,
}: {
  busy: boolean;
  onConfirm: (reason: ArchiveReason, notes: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ArchiveReason>('donated');
  const [notes, setNotes] = useState('');

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Archive item"
      trigger={
        <Button variant="secondary">
          <LuArchive /> Archive
        </Button>
      }
      footer={
        <Button disabled={busy} onClick={() => onConfirm(reason, notes)}>
          Archive
        </Button>
      }
    >
      <p className={ui.muted}>It leaves your wardrobe but keeps its history.</p>
      <div className={ui.chips}>
        {(Object.keys(REASONS) as ArchiveReason[]).map((key) => (
          <Chip key={key} pressed={reason === key} onClick={() => setReason(key)}>
            {REASONS[key]}
          </Chip>
        ))}
      </div>
      <Field label="Notes (optional)">
        <textarea
          className={ui.input}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. sold on Vinted"
        />
      </Field>
    </Sheet>
  );
}

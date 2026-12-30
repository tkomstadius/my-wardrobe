import { useState } from 'react';
import { LuCheck, LuPencil, LuTrash2 } from 'react-icons/lu';
import { type LoaderFunctionArgs, useLoaderData, useNavigate, useRevalidator } from 'react-router';
import { ItemGrid, ItemTile } from '../components/items/ItemTile';
import { Collage } from '../components/outfits/OutfitCard';
import styles from '../components/outfits/outfits.module.css';
import { Button, Chip, EmptyState, Header, IconLink, ui } from '../components/ui';
import { ConfirmSheet } from '../components/ui/Sheet';
import type { OutfitRating } from '../types/outfit';
import { formatDateDisplay } from '../utils/dateFormatter';
import { logWears } from '../utils/logWears';
import { outfitTitle, RATINGS } from '../utils/outfitText';
import { getOutfitById, loadItems, removeOutfit, updateOutfit } from '../utils/storageCommands';
import { showError } from '../utils/toast';
import { isWornToday } from '../utils/wardrobeFilters';

export async function loader({ params }: LoaderFunctionArgs) {
  const [outfit, items] = await Promise.all([getOutfitById(params.id ?? ''), loadItems(true)]);
  return { outfit, items };
}

export function OutfitDetailPage() {
  const { outfit, items } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [busy, setBusy] = useState(false);

  if (!outfit) {
    return (
      <div className={ui.page}>
        <Header title="Not found" back="/outfits" />
        <EmptyState title="Outfit not found" />
      </div>
    );
  }

  const pieces = items.filter((item) => outfit.itemIds.includes(item.id));
  const wearable = pieces.filter((item) => !item.archivedAt && !isWornToday(item));

  const rate = async (rating: OutfitRating) => {
    try {
      await updateOutfit(outfit.id, { rating });
      revalidator.revalidate();
    } catch (error) {
      console.error('Failed to rate outfit:', error);
      showError('Could not save the rating. Please try again.');
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await removeOutfit(outfit.id);
      navigate('/outfits', { replace: true });
    } catch (error) {
      console.error('Failed to delete outfit:', error);
      showError('Could not delete outfit. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className={ui.page}>
      <Header
        title={outfitTitle(outfit)}
        subtitle={formatDateDisplay(outfit.createdAt)}
        back="/outfits"
        actions={
          <IconLink to={`/edit-outfit/${outfit.id}`} label="Edit outfit">
            <LuPencil />
          </IconLink>
        }
      />

      {outfit.photo ? (
        <img className={styles.hero} src={outfit.photo} alt="Outfit" />
      ) : (
        <Collage outfit={outfit} items={items} />
      )}

      {/* The header clips long text, so repeat a long note in full */}
      {outfit.notes && (outfit.notes !== outfitTitle(outfit) || outfit.notes.length > 30) && (
        <p>{outfit.notes}</p>
      )}

      <div className={ui.chips}>
        {RATINGS.map((r) => (
          <Chip key={r.value} pressed={outfit.rating === r.value} onClick={() => rate(r.value)}>
            {r.emoji} {r.label}
          </Chip>
        ))}
      </div>

      <h2>
        {pieces.length} {pieces.length === 1 ? 'item' : 'items'}
      </h2>
      <ItemGrid>
        {pieces.map((item) => (
          <ItemTile key={item.id} item={item} flag={item.archivedAt ? 'Archived' : undefined} />
        ))}
      </ItemGrid>

      <ConfirmSheet
        title="Delete outfit"
        description="This deletes the outfit. Your items are not affected."
        confirmLabel="Delete outfit"
        busy={busy}
        onConfirm={remove}
        trigger={
          <Button variant="danger">
            <LuTrash2 /> Delete
          </Button>
        }
      />

      <div className={ui.stickyBar}>
        <Button
          disabled={busy || wearable.length === 0}
          onClick={async () => {
            setBusy(true);
            await logWears(wearable, () => revalidator.revalidate());
            setBusy(false);
          }}
        >
          <LuCheck />
          {wearable.length === 0 ? 'Worn today' : 'Wear this today'}
        </Button>
      </div>
    </div>
  );
}

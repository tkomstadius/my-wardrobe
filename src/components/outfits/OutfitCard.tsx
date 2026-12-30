import { LuLayers } from 'react-icons/lu';
import { Link } from 'react-router';
import type { Outfit } from '../../types/outfit';
import type { WardrobeItem } from '../../types/wardrobe';
import { outfitSummary, outfitTitle } from '../../utils/outfitText';
import { cx, ui } from '../ui';
import styles from './outfits.module.css';

/** The outfit photo, or a collage of its items when there isn't one */
export function Collage({ outfit, items }: { outfit: Outfit; items: WardrobeItem[] }) {
  if (outfit.photo) {
    return (
      <div className={styles.collage} data-count="1">
        <img src={outfit.photo} alt="" loading="lazy" />
      </div>
    );
  }

  const pieces = outfit.itemIds.flatMap((id) => items.find((i) => i.id === id) ?? []).slice(0, 4);
  return (
    <div className={styles.collage} data-count={pieces.length}>
      {pieces.length === 0 ? (
        <span className={styles.collageEmpty}>
          <LuLayers />
        </span>
      ) : (
        pieces.map((item) => <img key={item.id} src={item.imageUrl} alt="" loading="lazy" />)
      )}
    </div>
  );
}

export function OutfitCard({ outfit, items }: { outfit: Outfit; items: WardrobeItem[] }) {
  return (
    <Link to={`/outfit/${outfit.id}`} className={styles.card}>
      <Collage outfit={outfit} items={items} />
      {outfit.rating === 1 && <span className={cx(ui.sticker, styles.cardSticker)}>Fave!</span>}
      <h3 className={styles.cardTitle}>{outfitTitle(outfit)}</h3>
      <p className={ui.muted}>{outfitSummary(outfit)}</p>
    </Link>
  );
}

export function OutfitGrid({ children }: { children: React.ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

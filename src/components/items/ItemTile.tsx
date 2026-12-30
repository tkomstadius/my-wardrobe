import { LuCheck } from 'react-icons/lu';
import { Link } from 'react-router';
import type { WardrobeItem } from '../../types/wardrobe';
import { itemTitle, wornLabel } from '../../utils/itemText';
import { cx } from '../ui';
import styles from './items.module.css';

interface ItemTileProps {
  item: WardrobeItem;
  sub?: string;
  flag?: string;
  /** Makes the tile a toggle instead of a link to the item */
  onToggle?: (item: WardrobeItem) => void;
  selected?: boolean;
  disabled?: boolean;
}

export function ItemTile({ item, sub, flag, onToggle, selected, disabled }: ItemTileProps) {
  const failed = item.processingStatus === 'failed';
  const badge = flag ?? (failed ? 'Failed' : undefined);
  const content = (
    <>
      <span className={styles.thumb}>
        <img src={item.imageUrl} alt="" loading="lazy" />
        {(selected || disabled) && (
          <span className={styles.check}>
            <LuCheck />
          </span>
        )}
        {badge && <span className={styles.flag}>{badge}</span>}
      </span>
      <span className={styles.name}>{itemTitle(item)}</span>
      <span className={styles.sub}>{sub ?? wornLabel(item.wearCount)}</span>
    </>
  );

  if (onToggle) {
    return (
      <button
        type="button"
        className={styles.tile}
        onClick={() => onToggle(item)}
        aria-pressed={Boolean(selected)}
        disabled={disabled}
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={`/item/${item.id}`} className={cx(styles.tile)}>
      {content}
    </Link>
  );
}

export function ItemGrid({ children }: { children: React.ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

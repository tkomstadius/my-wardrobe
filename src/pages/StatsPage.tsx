import { useMemo, useState } from 'react';
import { LuCalendarDays, LuChevronDown, LuChevronUp } from 'react-icons/lu';
import { Link, useLoaderData } from 'react-router';
import { OutfitCard, OutfitGrid } from '../components/outfits/OutfitCard';
import { Button, ButtonLink, Chip, EmptyState, Header, IconLink, ui } from '../components/ui';
import type { WardrobeItem } from '../types/wardrobe';
import { CATEGORY_TITLES } from '../utils/categories';
import { itemTitle } from '../utils/itemText';
import {
  calculateFullStats,
  calculateOutfitSeasonalStats,
  calculateYearlySpending,
  type Season,
} from '../utils/statsCalculations';
import { loadItems, loadOutfits } from '../utils/storageCommands';
import styles from './StatsPage.module.css';

export async function loader() {
  const [items, outfits] = await Promise.all([loadItems(), loadOutfits()]);
  return { items, outfits };
}

function Row({ item, sub, value }: { item: WardrobeItem; sub?: string; value: string }) {
  return (
    <Link to={`/item/${item.id}`} className={styles.row}>
      <img src={item.imageUrl} alt="" loading="lazy" />
      <div className={styles.rowText}>
        <p>{itemTitle(item)}</p>
        <p className={ui.muted}>{sub ?? CATEGORY_TITLES[item.category]}</p>
      </div>
      <span className={styles.value}>{value}</span>
    </Link>
  );
}

const VIEWS = { most: 'Most worn', least: 'Least worn', never: 'Never worn' } as const;

export function StatsPage() {
  const { items, outfits } = useLoaderData<typeof loader>();
  const stats = useMemo(() => calculateFullStats(items), [items]);
  const seasons = useMemo(() => calculateOutfitSeasonalStats(outfits), [outfits]);
  const years = useMemo(() => calculateYearlySpending(items), [items]);
  const [view, setView] = useState<keyof typeof VIEWS>('most');
  const [showAll, setShowAll] = useState(false);
  const [season, setSeason] = useState<Season | null>(null);
  const [showMoney, setShowMoney] = useState(false);
  const [year, setYear] = useState<number | null | undefined>(undefined);

  if (items.length === 0) {
    return (
      <div className={ui.page}>
        <Header title="Stats" />
        <EmptyState title="Nothing to count yet">
          <ButtonLink to="/add-item">Add an item</ButtonLink>
        </EmptyState>
      </div>
    );
  }

  const list = { most: stats.mostWorn, least: stats.leastWorn, never: stats.neverWorn }[view];
  const maxWears = Math.max(1, ...stats.categoryWears.map((c) => c.wears));
  const picked = seasons.find((s) => s.season === season);

  return (
    <div className={ui.page}>
      <Header
        title="Stats"
        actions={
          <IconLink to="/calendar" label="Calendar">
            <LuCalendarDays />
          </IconLink>
        }
      />

      <div className={styles.hero}>
        <Link to="/items" className={styles.big}>
          <strong>{stats.totalItems}</strong>items
        </Link>
        <div className={styles.big}>
          <strong>{stats.totalWears}</strong>wears
        </div>
        <Link to="/items?wear=never" className={styles.big}>
          <strong>{items.filter((i) => i.wearCount === 0).length}</strong>never worn
        </Link>
      </div>
      <p className={ui.muted}>{stats.averageWears.toFixed(1)} wears per item on average</p>

      <section className={styles.section}>
        <h2>Item activity</h2>
        <div className={ui.chips}>
          {(Object.keys(VIEWS) as Array<keyof typeof VIEWS>).map((key) => (
            <Chip
              key={key}
              pressed={view === key}
              onClick={() => {
                setView(key);
                setShowAll(false);
              }}
            >
              {VIEWS[key]}
            </Chip>
          ))}
        </div>
        {list.length === 0 && <p className={ui.muted}>Nothing here.</p>}
        <div>
          {list.slice(0, showAll ? undefined : 5).map((item) => (
            <Row
              key={item.id}
              item={item}
              value={`${view === 'never' ? item.wearCount : item.wearHistory.length}×`}
            />
          ))}
        </div>
        {list.length > 5 && (
          <Button variant="ghost" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show less' : `Show all ${list.length}`}
          </Button>
        )}
      </section>

      <section className={styles.section}>
        <h2>Wears by category</h2>
        {stats.categoryWears
          .filter((c) => c.count > 0)
          .map((c) => (
            <div key={c.category} className={styles.bar}>
              <div>
                <span>{c.category}</span>
                <span className={ui.muted}>
                  {c.wears} {c.wears === 1 ? 'wear' : 'wears'} · {c.count}{' '}
                  {c.count === 1 ? 'item' : 'items'}
                </span>
              </div>
              <progress
                className={styles.track}
                value={c.wears}
                max={maxWears}
                aria-label={`${c.category} wears`}
              />
            </div>
          ))}
      </section>

      {stats.categoryFavorites.length > 0 && (
        <section className={styles.section}>
          <h2>Favorite per category</h2>
          <div>
            {stats.categoryFavorites.map(({ category, item, wearRate }) => (
              <Row key={item.id} item={item} sub={category} value={`${wearRate.toFixed(1)}×/mo`} />
            ))}
          </div>
        </section>
      )}

      {outfits.length > 0 && (
        <section className={styles.section}>
          <h2>Outfits by season</h2>
          <div className={ui.chips}>
            {seasons.map((s) => (
              <Chip
                key={s.season}
                pressed={season === s.season}
                disabled={s.count === 0}
                onClick={() => setSeason(season === s.season ? null : s.season)}
              >
                {s.label} · {s.count}
              </Chip>
            ))}
          </div>
          {picked && (
            <OutfitGrid>
              {picked.outfits.map((outfit) => (
                <OutfitCard key={outfit.id} outfit={outfit} items={items} />
              ))}
            </OutfitGrid>
          )}
        </section>
      )}

      <Button
        variant="secondary"
        aria-expanded={showMoney}
        onClick={() => setShowMoney(!showMoney)}
      >
        Money {showMoney ? <LuChevronUp /> : <LuChevronDown />}
      </Button>

      {showMoney && (
        <>
          <div className={styles.pairs}>
            <div className={styles.pair}>
              <strong>{stats.totalValue.toFixed(0)} kr</strong>total value
            </div>
            <div className={styles.pair}>
              <strong>
                {stats.avgCostPerWear ? `${stats.avgCostPerWear.toFixed(0)} kr` : '–'}
              </strong>
              average per wear
            </div>
            <div className={styles.pair}>
              <strong>{stats.secondHandPercentage.toFixed(0)}%</strong>second-hand
            </div>
          </div>

          {[
            { title: 'Best value', rows: stats.bestValue },
            { title: 'Worst value', rows: stats.worstValue },
          ]
            .filter((group) => group.rows.length > 0)
            .map((group) => (
              <section key={group.title} className={styles.section}>
                <h2>{group.title}</h2>
                <div>
                  {group.rows.map(({ item, costPerWear }) => (
                    <Row
                      key={item.id}
                      item={item}
                      sub={`${item.wearCount} ${item.wearCount === 1 ? 'wear' : 'wears'}`}
                      value={`${costPerWear.toFixed(0)} kr`}
                    />
                  ))}
                </div>
              </section>
            ))}

          <section className={styles.section}>
            <h2>Spending by year</h2>
            {years.map((row) => (
              <div key={row.year ?? 'unknown'}>
                <button
                  type="button"
                  className={styles.row}
                  aria-expanded={year === row.year}
                  onClick={() => setYear(year === row.year ? undefined : row.year)}
                >
                  <div className={styles.rowText}>
                    <p>{row.year ?? 'Unknown year'}</p>
                    <p className={ui.muted}>
                      {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                  <span className={styles.value}>
                    {row.itemsWithPrice > 0 ? `${row.totalSpent.toFixed(0)} kr` : '–'}
                  </span>
                  {year === row.year ? <LuChevronUp /> : <LuChevronDown />}
                </button>
                {year === row.year &&
                  row.items.map((item) => (
                    <Row
                      key={item.id}
                      item={item}
                      value={item.price ? `${item.price.toFixed(0)} kr` : '–'}
                    />
                  ))}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

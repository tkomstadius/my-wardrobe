import { LuPlus } from 'react-icons/lu';
import { useLoaderData, useSearchParams } from 'react-router';
import { OutfitCard, OutfitGrid } from '../components/outfits/OutfitCard';
import { Button, ButtonLink, Chip, EmptyState, Header, IconLink, ui } from '../components/ui';
import { getSeason } from '../utils/statsCalculations';
import { loadItems, loadOutfits } from '../utils/storageCommands';

const FILTERS = {
  all: 'All',
  loved: 'Loved',
  season: 'This season',
  unrated: 'Unrated',
} as const;
type Filter = keyof typeof FILTERS;

export async function loader() {
  const [outfits, items] = await Promise.all([loadOutfits(), loadItems(true)]);
  return { outfits, items };
}

export function OutfitsPage() {
  const { outfits, items } = useLoaderData<typeof loader>();
  const [params, setParams] = useSearchParams();
  const requested = params.get('filter') as Filter;
  const filter: Filter = requested in FILTERS ? requested : 'all';
  const byRating = params.get('sort') === 'rating';

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const season = getSeason(new Date());
  const shown = outfits
    .filter((o) => {
      if (filter === 'loved') return o.rating === 1;
      if (filter === 'unrated') return o.rating === undefined;
      if (filter === 'season') return getSeason(o.createdAt) === season;
      return true;
    })
    .sort(
      (a, b) =>
        (byRating ? (b.rating ?? -2) - (a.rating ?? -2) : 0) ||
        b.createdAt.getTime() - a.createdAt.getTime(),
    );

  return (
    <div className={ui.page}>
      <Header
        title="Outfits"
        actions={
          <IconLink to="/create-outfit" label="New outfit">
            <LuPlus />
          </IconLink>
        }
      />

      {outfits.length === 0 ? (
        <EmptyState title="No outfits yet">
          <p>Put a few pieces together for a day you'd like to repeat.</p>
          <ButtonLink to="/create-outfit">Create an outfit</ButtonLink>
        </EmptyState>
      ) : (
        <>
          <div className={ui.chipRow}>
            {(Object.keys(FILTERS) as Filter[]).map((key) => (
              <Chip
                key={key}
                pressed={filter === key}
                onClick={() => set('filter', key === 'all' ? null : key)}
              >
                {FILTERS[key]}
              </Chip>
            ))}
          </div>
          <Button
            variant="ghost"
            className={ui.textButton}
            onClick={() => set('sort', byRating ? null : 'rating')}
          >
            {shown.length} {shown.length === 1 ? 'outfit' : 'outfits'} ·{' '}
            {byRating ? 'Best rated first' : 'Newest first'}
          </Button>
          {shown.length === 0 ? (
            <EmptyState title="Nothing matches" />
          ) : (
            <OutfitGrid>
              {shown.map((outfit) => (
                <OutfitCard key={outfit.id} outfit={outfit} items={items} />
              ))}
            </OutfitGrid>
          )}
        </>
      )}
    </div>
  );
}

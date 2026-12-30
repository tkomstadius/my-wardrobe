import { LuPlus } from 'react-icons/lu';
import {
  type LoaderFunctionArgs,
  useLoaderData,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';
import { type CategoryChoice, ItemBrowser } from '../components/items/ItemBrowser';
import { ItemGrid, ItemTile } from '../components/items/ItemTile';
import { Button, ButtonLink, EmptyState, Header, IconLink, ui } from '../components/ui';
import type { ItemCategory } from '../types/wardrobe';
import { CATEGORY_IDS } from '../utils/categories';
import { formatDateDisplay } from '../utils/dateFormatter';
import {
  EMPTY_FILTERS,
  filtersFromParams,
  filtersToParams,
  type ItemFilters,
  SORTS,
} from '../utils/itemFilters';
import { costPerWear } from '../utils/itemText';
import { loadItems } from '../utils/storageCommands';

export async function loader(_args: LoaderFunctionArgs) {
  return { items: await loadItems(true) };
}

export function ItemsPage() {
  const { items } = useLoaderData<typeof loader>();
  const { category: param } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const category: CategoryChoice = CATEGORY_IDS.includes(param as ItemCategory)
    ? (param as ItemCategory)
    : 'all';
  const filters = filtersFromParams(params);

  // Filters live in the URL so coming back from an item keeps them
  const options = { replace: true, preventScrollReset: true };
  const setFilters = (next: ItemFilters) => setParams(filtersToParams(next), options);
  const setCategory = (next: CategoryChoice) => {
    const query = filtersToParams({ ...filters, type: [] }).toString();
    const path = next === 'all' ? '/items' : `/items/${next}`;
    navigate(query ? `${path}?${query}` : path, options);
  };

  return (
    <div className={ui.page}>
      <Header
        title="Items"
        actions={
          <IconLink to="/add-item" label="Add item">
            <LuPlus />
          </IconLink>
        }
      />

      {items.length === 0 ? (
        <EmptyState title="Your wardrobe is empty">
          <ButtonLink to="/add-item">Add your first item</ButtonLink>
        </EmptyState>
      ) : (
        <ItemBrowser
          items={items}
          category={category}
          onCategoryChange={setCategory}
          filters={filters}
          onFiltersChange={setFilters}
          allowArchived
        >
          {(results, total) =>
            results.length === 0 ? (
              <EmptyState title="Nothing matches">
                <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>
                  Clear search and filters
                </Button>
              </EmptyState>
            ) : (
              <>
                <p className={ui.muted}>
                  {results.length === total
                    ? `${total} ${total === 1 ? 'item' : 'items'}`
                    : `${results.length} of ${total} items`}{' '}
                  · {SORTS[filters.sort]}
                </p>
                <ItemGrid>
                  {results.map((item) => {
                    const cpw = costPerWear(item);
                    return (
                      <ItemTile
                        key={item.id}
                        item={item}
                        sub={
                          item.archivedAt
                            ? formatDateDisplay(item.archivedAt)
                            : filters.sort === 'cpw' && cpw !== null
                              ? `${cpw.toFixed(0)} kr per wear`
                              : undefined
                        }
                      />
                    );
                  })}
                </ItemGrid>
              </>
            )
          }
        </ItemBrowser>
      )}
    </div>
  );
}

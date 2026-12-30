import { format } from 'date-fns';
import { useState } from 'react';
import { LuCalendarDays, LuSettings } from 'react-icons/lu';
import { useLoaderData, useRevalidator } from 'react-router';
import { ItemGrid, ItemTile } from '../components/items/ItemTile';
import { Collage } from '../components/outfits/OutfitCard';
import { SuggestionSheet } from '../components/outfits/SuggestionSheet';
import styles from '../components/today/today.module.css';
import { WearLogger } from '../components/today/WearLogger';
import { Button, ButtonLink, Chip, cx, EmptyState, Header, IconLink, ui } from '../components/ui';
import { useWeather } from '../contexts/WeatherContext';
import type { Outfit, OutfitRating } from '../types/outfit';
import type { WardrobeItem } from '../types/wardrobe';
import { getDaysSinceLastWorn } from '../utils/dateFormatter';
import {
  findUnratedOutfits,
  markOutfitAsPrompted,
  wasOutfitPrompted,
} from '../utils/outfitRatingPrompt';
import { outfitTitle, RATINGS } from '../utils/outfitText';
import { loadItems, loadOutfits, updateOutfit } from '../utils/storageCommands';
import { showError } from '../utils/toast';
import { getNeglectedItems } from '../utils/wardrobeFilters';

export async function loader() {
  const [items, outfits] = await Promise.all([loadItems(), loadOutfits()]);
  return { items, outfits };
}

export function TodayPage() {
  const { items, outfits } = useLoaderData<typeof loader>();
  const { weatherData } = useWeather();

  const date = format(new Date(), 'EEE d MMM');
  const weather = weatherData
    ? ` · ${weatherData.actualTemp}, feels ${weatherData.feelsLikeTemp}${
        weatherData.precipitation === '0mm' ? '' : ' · rain'
      }`
    : '';
  const neglected = getNeglectedItems(items)
    .filter((item) => item.wearHistory.length > 0)
    .slice(0, 3);

  return (
    <div className={ui.page}>
      <Header
        subtitle={date + weather}
        title="Today"
        actions={
          <>
            <IconLink to="/calendar" label="Calendar">
              <LuCalendarDays />
            </IconLink>
            <IconLink to="/settings" label="Settings">
              <LuSettings />
            </IconLink>
          </>
        }
      />

      {items.length === 0 ? (
        <EmptyState title="Let's fill this wardrobe">
          <p>Add your first item to start logging what you wear.</p>
          <ButtonLink to="/add-item">Add an item</ButtonLink>
        </EmptyState>
      ) : (
        <>
          <WearLogger
            items={items}
            secondaryAction={<SuggestionSheet items={items} weatherData={weatherData} />}
          />
          <RatingCard outfits={outfits} items={items} />
          {neglected.length > 0 && (
            <section className={ui.page}>
              <div className={styles.sectionHead}>
                <h2>Not worn in a while</h2>
                <ButtonLink variant="ghost" to="/items?wear=neglected&sort=least">
                  See all
                </ButtonLink>
              </div>
              <ItemGrid>
                {neglected.map((item) => (
                  <ItemTile
                    key={item.id}
                    item={item}
                    sub={`${getDaysSinceLastWorn(item.wearHistory)} days`}
                  />
                ))}
              </ItemGrid>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** Asks about one unrated outfit at a time, inline rather than as a pop-up */
function RatingCard({ outfits, items }: { outfits: Outfit[]; items: WardrobeItem[] }) {
  const revalidator = useRevalidator();
  const [, setSkipped] = useState(0);
  const [saving, setSaving] = useState(false);
  const outfit = findUnratedOutfits(outfits).find((o) => !wasOutfitPrompted(o.id));
  if (!outfit) return null;

  const rate = async (rating: OutfitRating) => {
    setSaving(true);
    try {
      await updateOutfit(outfit.id, { rating });
      revalidator.revalidate();
    } catch (error) {
      console.error('Failed to save rating:', error);
      showError('Could not save the rating. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={cx(ui.card, styles.ratingCard)}>
      <h2>How was “{outfitTitle(outfit)}”?</h2>
      <div className={styles.ratingPhoto}>
        <Collage outfit={outfit} items={items} />
      </div>
      <div className={styles.ratings}>
        {RATINGS.map((rating) => (
          <Button
            key={rating.value}
            variant="secondary"
            disabled={saving}
            onClick={() => rate(rating.value)}
          >
            {rating.emoji} {rating.label}
          </Button>
        ))}
      </div>
      <Chip
        onClick={() => {
          markOutfitAsPrompted(outfit.id);
          setSkipped((n) => n + 1);
        }}
      >
        Skip this one
      </Chip>
    </section>
  );
}

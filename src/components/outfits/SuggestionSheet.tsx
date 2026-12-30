import { useState } from 'react';
import { LuCheck, LuRefreshCw, LuSparkles } from 'react-icons/lu';
import { useRevalidator } from 'react-router';
import type { WeatherData } from '../../contexts/WeatherContext';
import type { WardrobeItem } from '../../types/wardrobe';
import { logWears } from '../../utils/logWears';
import { requestOutfitSuggestion } from '../../utils/outfitAiSuggestion';
import { isWornToday } from '../../utils/wardrobeFilters';
import { ItemGrid, ItemTile } from '../items/ItemTile';
import { Button, Chip, Spinner, ui } from '../ui';
import { Sheet } from '../ui/Sheet';

type LoadState = 'mood' | 'loading' | 'ready' | 'empty' | 'error';

const MOOD_OPTIONS = [
  { value: 'comfortable', label: 'Extra comfortable' },
  { value: 'edgy', label: 'Give me an edge' },
  { value: 'pick-me-up', label: 'Pick me up' },
  { value: 'polished', label: 'Polished' },
  { value: 'cozy', label: 'Cozy' },
];

export function SuggestionSheet({
  items,
  weatherData,
}: {
  items: WardrobeItem[];
  weatherData: WeatherData | null;
}) {
  const revalidator = useRevalidator();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LoadState>('mood');
  const [mood, setMood] = useState<string | null>(null);
  const [suggestedIds, setSuggestedIds] = useState<string[]>([]);
  // Everything shown earlier, so "Try another" keeps moving on instead of bouncing back
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [rationale, setRationale] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLogging, setIsLogging] = useState(false);

  const fetchSuggestion = async (
    moodValue: string | null,
    exclude: string[] = [],
    avoid: string[] = [],
  ) => {
    setMood(moodValue);
    setState('loading');
    try {
      const result = await requestOutfitSuggestion(weatherData, moodValue, exclude, avoid);
      if (!result) {
        setState('empty');
        return;
      }
      setSuggestedIds(result.itemIds);
      setRationale(result.rationale);
      setState('ready');
    } catch (err) {
      console.error('Failed to get outfit suggestion:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
      setState('error');
    }
  };

  const suggested = items.filter((item) => suggestedIds.includes(item.id));
  const unworn = suggested.filter((item) => !isWornToday(item));

  const tryAnother = () => {
    const avoid = seenIds.filter((id) => !suggestedIds.includes(id));
    setSeenIds([...avoid, ...suggestedIds]);
    fetchSuggestion(mood, suggestedIds, avoid);
  };

  const wear = async () => {
    setIsLogging(true);
    if (await logWears(unworn, () => revalidator.revalidate())) setOpen(false);
    setIsLogging(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setState('mood');
          setSeenIds([]);
        }
      }}
      title="Suggested outfit"
      trigger={
        <Button variant="secondary">
          <LuSparkles />
          Suggest
        </Button>
      }
      footer={
        state === 'ready' ? (
          <>
            <Button variant="secondary" onClick={tryAnother}>
              <LuRefreshCw />
              Another
            </Button>
            <Button onClick={wear} disabled={isLogging || unworn.length === 0}>
              <LuCheck />
              {isLogging ? 'Logging…' : unworn.length === 0 ? 'Logged' : 'Wear it'}
            </Button>
          </>
        ) : state === 'error' ? (
          <Button onClick={() => fetchSuggestion(mood)}>
            <LuRefreshCw />
            Retry
          </Button>
        ) : state === 'mood' ? (
          <Button onClick={() => fetchSuggestion(null)}>Surprise me</Button>
        ) : undefined
      }
    >
      {state === 'mood' && (
        <>
          <p className={ui.muted}>What's the mood today?</p>
          <div className={ui.chips}>
            {MOOD_OPTIONS.map((option) => (
              <Chip key={option.value} onClick={() => fetchSuggestion(option.value)}>
                {option.label}
              </Chip>
            ))}
          </div>
        </>
      )}
      {state === 'loading' && (
        <>
          <Spinner />
          <p className={ui.muted}>Putting together an outfit…</p>
        </>
      )}
      {state === 'empty' && (
        <p className={ui.muted}>No eligible items to suggest an outfit from right now.</p>
      )}
      {state === 'error' && <p className={ui.error}>{errorMessage}</p>}
      {state === 'ready' && (
        <>
          {rationale && <p className={ui.muted}>{rationale}</p>}
          <ItemGrid>
            {suggested.map((item) => (
              <ItemTile key={item.id} item={item} />
            ))}
          </ItemGrid>
        </>
      )}
    </Sheet>
  );
}

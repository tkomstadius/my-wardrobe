import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  redirect,
  useActionData,
  useLoaderData,
} from 'react-router';
import { ItemForm, readItemForm } from '../components/items/ItemForm';
import styles from '../components/items/ItemForm.module.css';
import { EmptyState, Field, Header, ui } from '../components/ui';
import {
  clearItemAiAnalysis,
  triggerEmbeddingRegeneration,
  triggerItemProcessing,
} from '../utils/aiProcessing';
import { CATEGORY_IDS } from '../utils/categories';
import {
  getAllBrands,
  getItemById,
  getItemStoragePath,
  updateItem,
} from '../utils/storageCommands';
import { getCurrentUserId } from '../utils/supabase';
import { dataUrlToBlob, uploadItemImage } from '../utils/supabaseStorage';

const AI_FIELDS = [
  { key: 'category', label: 'Category', placeholder: 'e.g. sweater' },
  { key: 'color', label: 'Color', placeholder: 'e.g. black' },
  { key: 'pattern', label: 'Pattern', placeholder: 'e.g. solid' },
  { key: 'material', label: 'Material', placeholder: 'e.g. cotton' },
] as const;

export async function clientLoader({ params }: LoaderFunctionArgs) {
  const { id } = params;
  if (!id) return { item: null, brands: [] };
  const [item, brands] = await Promise.all([getItemById(id), getAllBrands()]);
  return { item, brands };
}

export async function clientAction({ request, params }: ActionFunctionArgs) {
  const { id } = params;
  if (!id) return { error: 'Item ID is required' };

  const data = await request.formData();
  const fields = readItemForm(data);

  if (!fields.imageUrl) return { error: 'Please add an image of the item' };
  if (!CATEGORY_IDS.includes(fields.category)) return { error: 'Please select a valid category' };

  try {
    const existing = await getItemById(id);
    if (!existing) return { error: 'Item not found' };

    const imageChanged = fields.imageUrl.startsWith('data:');
    const storagePath = imageChanged
      ? await uploadItemImage(await getCurrentUserId(), id, dataUrlToBlob(fields.imageUrl))
      : ((await getItemStoragePath(id)) ?? '');

    const description = ((data.get('aiDescription') as string | null) ?? '').trim();
    const descriptionChanged = description !== (existing.description?.trim() ?? '');
    const metadata = Object.fromEntries(
      AI_FIELDS.map(({ key }) => [key, ((data.get(`ai_${key}`) as string | null) ?? '').trim()]),
    );

    // Only the form's own fields — wear history, wear count (derived in the DB) and processing
    // status are left untouched so a stale copy can't overwrite concurrent changes to them.
    await updateItem(id, {
      ...fields,
      imageUrl: storagePath,
      description: description || undefined,
      metadata: Object.values(metadata).some(Boolean) ? metadata : undefined,
    });

    let watch = false;
    if (imageChanged) {
      // Must be awaited before triggering — otherwise process-item could read the stale analysis
      // and skip the new photo. Takes precedence over manual text edits in the same request.
      await clearItemAiAnalysis(id);
      triggerItemProcessing(id, storagePath);
      watch = true;
    } else if (descriptionChanged && description) {
      // Only the embedding needs to change; re-running the image pipeline would undo the edit.
      triggerEmbeddingRegeneration(id, description);
      watch = true;
    }

    return redirect(`/item/${id}${watch ? '?reprocessing=true' : ''}`);
  } catch (err) {
    console.error('Failed to update item:', err);
    return { error: 'Failed to save changes. Please try again.' };
  }
}

export function EditItemPage() {
  const { item, brands } = useLoaderData<typeof clientLoader>();
  const actionData = useActionData<{ error?: string }>();

  if (!item) return <EmptyState title="Item not found" />;

  return (
    <div className={ui.page}>
      <Header title="Edit item" back={`/item/${item.id}`} />
      <ItemForm
        key={item.id}
        item={item}
        brands={brands}
        error={actionData?.error}
        submitLabel="Save changes"
      >
        <details className={styles.details}>
          <summary>AI analysis</summary>
          <div>
            <p className={ui.muted}>Fix anything the AI got wrong.</p>
            <Field label="Description">
              <textarea
                className={ui.input}
                name="aiDescription"
                rows={4}
                defaultValue={item.description}
                placeholder="No AI description yet"
              />
            </Field>
            {AI_FIELDS.map(({ key, label, placeholder }) => {
              const value = item.metadata?.[key];
              return (
                <Field key={key} label={label}>
                  <input
                    className={ui.input}
                    name={`ai_${key}`}
                    defaultValue={typeof value === 'string' ? value : ''}
                    placeholder={placeholder}
                  />
                </Field>
              );
            })}
          </div>
        </details>
      </ItemForm>
    </div>
  );
}

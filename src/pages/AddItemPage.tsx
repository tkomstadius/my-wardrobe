import { type ActionFunctionArgs, redirect, useActionData, useLoaderData } from 'react-router';
import { ItemForm, readItemForm } from '../components/items/ItemForm';
import { Header, ui } from '../components/ui';
import type { WardrobeItem } from '../types/wardrobe';
import { triggerItemProcessing } from '../utils/aiProcessing';
import { generateId, getAllBrands, saveItem } from '../utils/storageCommands';
import { getCurrentUserId } from '../utils/supabase';
import { dataUrlToBlob, uploadItemImage } from '../utils/supabaseStorage';

export async function clientLoader() {
  return { brands: await getAllBrands() };
}

export async function clientAction({ request }: ActionFunctionArgs) {
  const fields = readItemForm(await request.formData());

  if (!fields.imageUrl) return { error: 'Please add an image of the item' };
  if (!fields.category) return { error: 'Please select a category' };

  try {
    const now = new Date();
    const id = generateId();
    const userId = await getCurrentUserId();
    const storagePath = await uploadItemImage(userId, id, dataUrlToBlob(fields.imageUrl));

    const item: WardrobeItem = {
      ...fields,
      imageUrl: storagePath,
      id,
      wearCount: fields.initialWearCount ?? 0,
      wearHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveItem(item);

    // Fire-and-forget: do not block returning control to the user on processing finishing.
    triggerItemProcessing(id, storagePath);

    // justAdded tells the detail page to watch this item's processing status even before its
    // first status write ('pending') has necessarily landed yet.
    return redirect(`/item/${id}?justAdded=true`);
  } catch (err) {
    console.error('Failed to save item:', err);
    return { error: 'Failed to save item. Please try again.' };
  }
}

export function AddItemPage() {
  const { brands } = useLoaderData<typeof clientLoader>();
  const actionData = useActionData<{ error?: string }>();

  return (
    <div className={ui.page}>
      <Header title="Add item" back="/items" />
      <ItemForm brands={brands} error={actionData?.error} submitLabel="Save item" />
    </div>
  );
}

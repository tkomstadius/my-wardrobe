import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  redirect,
  useActionData,
  useLoaderData,
} from 'react-router';
import { OutfitBuilder, readOutfitForm } from '../components/outfits/OutfitBuilder';
import { EmptyState, Header, ui } from '../components/ui';
import { getOutfitById, loadItems, updateOutfit } from '../utils/storageCommands';
import { getCurrentUserId } from '../utils/supabase';
import { dataUrlToBlob, uploadOutfitPhoto } from '../utils/supabaseStorage';

export async function loader({ params }: LoaderFunctionArgs) {
  const [outfit, items] = await Promise.all([getOutfitById(params.id ?? ''), loadItems(true)]);
  return { outfit, items };
}

export async function action({ request, params }: ActionFunctionArgs) {
  const { id } = params;
  if (!id) return { error: 'Outfit ID is required' };

  const { imageUrl, ...fields } = readOutfitForm(await request.formData());

  try {
    // An unchanged photo is a signed URL — leave the stored path alone
    const photo = imageUrl.startsWith('data:')
      ? await uploadOutfitPhoto(await getCurrentUserId(), id, dataUrlToBlob(imageUrl))
      : undefined;
    await updateOutfit(id, { ...fields, photo });
    return redirect(`/outfit/${id}`);
  } catch (error) {
    console.error('Failed to update outfit:', error);
    return { error: 'Failed to update outfit. Please try again.' };
  }
}

export function EditOutfitPage() {
  const { outfit, items } = useLoaderData<typeof loader>();
  const actionData = useActionData<{ error?: string }>();

  if (!outfit) return <EmptyState title="Outfit not found" />;

  return (
    <div className={ui.page}>
      <Header title="Edit outfit" back={`/outfit/${outfit.id}`} />
      <OutfitBuilder
        key={outfit.id}
        items={items}
        outfit={outfit}
        submitLabel="Save changes"
        error={actionData?.error}
      />
    </div>
  );
}

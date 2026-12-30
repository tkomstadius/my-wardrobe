import { type ActionFunctionArgs, redirect, useActionData, useLoaderData } from 'react-router';
import { OutfitBuilder, readOutfitForm } from '../components/outfits/OutfitBuilder';
import { Header, ui } from '../components/ui';
import { addOutfit, generateId, loadItems } from '../utils/storageCommands';
import { getCurrentUserId } from '../utils/supabase';
import { dataUrlToBlob, uploadOutfitPhoto } from '../utils/supabaseStorage';

export async function loader() {
  return { items: await loadItems() };
}

export async function action({ request }: ActionFunctionArgs) {
  const { imageUrl, ...fields } = readOutfitForm(await request.formData());

  try {
    const photo = imageUrl.startsWith('data:')
      ? await uploadOutfitPhoto(await getCurrentUserId(), generateId(), dataUrlToBlob(imageUrl))
      : undefined;
    await addOutfit({ ...fields, photo });
    return redirect('/outfits');
  } catch (error) {
    console.error('Failed to save outfit:', error);
    return { error: 'Could not save outfit. Please try again.' };
  }
}

export function CreateOutfitPage() {
  const { items } = useLoaderData<typeof loader>();
  const actionData = useActionData<{ error?: string }>();

  return (
    <div className={ui.page}>
      <Header title="New outfit" back="/outfits" />
      <OutfitBuilder items={items} submitLabel="Save outfit" error={actionData?.error} />
    </div>
  );
}

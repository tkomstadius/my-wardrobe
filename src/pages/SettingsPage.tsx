import { LuArchive, LuLogOut } from 'react-icons/lu';
import { useLoaderData } from 'react-router';
import { Button, ButtonLink, Header, ui } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { loadItems } from '../utils/storageCommands';

export async function loader() {
  const items = await loadItems(true);
  const archived = items.filter((item) => item.archivedAt).length;
  return { active: items.length - archived, archived };
}

export function SettingsPage() {
  const { active, archived } = useLoaderData<typeof loader>();
  const { user, signOut } = useAuth();

  return (
    <div className={ui.page}>
      <Header title="Settings" back="/" />
      <section className={ui.card}>
        <p>
          {active} {active === 1 ? 'item' : 'items'} in your wardrobe, {archived} archived
        </p>
        <ButtonLink variant="secondary" to="/items?status=archived">
          <LuArchive /> See archived items
        </ButtonLink>
      </section>
      <section className={ui.card}>
        <p className={ui.muted}>Signed in as {user?.email}</p>
        <Button variant="secondary" onClick={signOut}>
          <LuLogOut /> Sign out
        </Button>
      </section>
    </div>
  );
}

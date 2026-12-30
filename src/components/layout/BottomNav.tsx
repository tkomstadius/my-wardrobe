import { LuChartColumn, LuLayers, LuShirt, LuSun } from 'react-icons/lu';
import { Link, useLocation } from 'react-router';
import styles from './BottomNav.module.css';

const TABS = [
  { to: '/', label: 'Today', Icon: LuSun, match: /^\/($|calendar|settings)/ },
  { to: '/items', label: 'Items', Icon: LuShirt, match: /^\/(items|item|add-item|edit-item)/ },
  { to: '/outfits', label: 'Outfits', Icon: LuLayers, match: /outfit/ },
  { to: '/stats', label: 'Stats', Icon: LuChartColumn, match: /^\/stats/ },
];

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className={styles.nav}>
      {TABS.map(({ to, label, Icon, match }) => (
        <Link
          key={to}
          to={to}
          className={styles.tab}
          aria-current={match.test(pathname) ? 'page' : undefined}
        >
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  );
}

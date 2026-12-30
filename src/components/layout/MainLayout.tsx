import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { useTrackHistory } from '../../hooks/useBackNavigation';
import { ErrorBoundary } from '../ui/Errors';
import { BottomNav } from './BottomNav';
import styles from './MainLayout.module.css';

export function MainLayout() {
  const navigation = useNavigation();
  const { pathname } = useLocation();
  useTrackHistory();

  return (
    <div className={styles.layout}>
      {/* Top of page on new navigations, previous position when going back */}
      <ScrollRestoration />
      {navigation.state === 'loading' && <div className={styles.progress} />}
      <main className={styles.main}>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <BottomNav />
    </div>
  );
}

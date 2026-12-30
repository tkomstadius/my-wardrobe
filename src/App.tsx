import { createBrowserRouter, redirect } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { MainLayout } from './components/layout/MainLayout';
import { Spinner, ui } from './components/ui';
import { RouteError } from './components/ui/Errors';
import { useAuth } from './contexts/AuthContext';
import {
  AddItemPage,
  clientAction as addItemAction,
  clientLoader as addItemLoader,
} from './pages/AddItemPage';
import { CalendarPage, loader as calendarLoader } from './pages/CalendarPage';
import {
  CreateOutfitPage,
  action as createOutfitAction,
  loader as createOutfitLoader,
} from './pages/CreateOutfitPage';
import {
  EditItemPage,
  clientAction as editItemAction,
  clientLoader as editItemLoader,
} from './pages/EditItemPage';
import {
  EditOutfitPage,
  action as editOutfitAction,
  loader as editOutfitLoader,
} from './pages/EditOutfitPage';
import { ItemDetailPage, loader as itemDetailLoader } from './pages/ItemDetailPage';
import { ItemsPage, loader as itemsLoader } from './pages/ItemsPage';
import { LoginPage } from './pages/LoginPage';
import { OutfitDetailPage, loader as outfitDetailLoader } from './pages/OutfitDetailPage';
import { OutfitsPage, loader as outfitsLoader } from './pages/OutfitsPage';
import { SettingsPage, loader as settingsLoader } from './pages/SettingsPage';
import { StatsPage, loader as statsLoader } from './pages/StatsPage';
import { TodayPage, loader as todayLoader } from './pages/TodayPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: (
      <div className={ui.centered}>
        <Spinner />
      </div>
    ),
    children: [
      { index: true, element: <TodayPage />, loader: todayLoader },
      { path: 'add-item', element: <AddItemPage />, loader: addItemLoader, action: addItemAction },
      { path: 'items', element: <ItemsPage />, loader: itemsLoader },
      // Former pages of their own, now filters on the items page
      { path: 'items/archived', loader: () => redirect('/items?status=archived') },
      { path: 'neglected', loader: () => redirect('/items?wear=neglected&sort=least') },
      { path: 'items/:category', element: <ItemsPage />, loader: itemsLoader },
      { path: 'item/:id', element: <ItemDetailPage />, loader: itemDetailLoader },
      {
        path: 'edit-item/:id',
        element: <EditItemPage />,
        loader: editItemLoader,
        action: editItemAction,
      },
      { path: 'outfits', element: <OutfitsPage />, loader: outfitsLoader },
      {
        path: 'create-outfit',
        element: <CreateOutfitPage />,
        loader: createOutfitLoader,
        action: createOutfitAction,
      },
      { path: 'outfit/:id', element: <OutfitDetailPage />, loader: outfitDetailLoader },
      {
        path: 'edit-outfit/:id',
        element: <EditOutfitPage />,
        loader: editOutfitLoader,
        action: editOutfitAction,
      },
      { path: 'stats', element: <StatsPage />, loader: statsLoader },
      { path: 'calendar', element: <CalendarPage />, loader: calendarLoader },
      { path: 'settings', element: <SettingsPage />, loader: settingsLoader },
    ],
  },
]);

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className={ui.centered}>
        <Spinner />
      </div>
    );
  }

  return isAuthenticated ? <RouterProvider router={router} /> : <LoginPage />;
}

export default App;

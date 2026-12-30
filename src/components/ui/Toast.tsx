import { Toast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';
import { LuX } from 'react-icons/lu';
import { toastManager } from '../../utils/toast';
import { ui } from '.';

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={toastManager} limit={2}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className={ui.toastViewport}>
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();

  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} className={ui.toast}>
      <Toast.Title className={ui.toastText} />
      <Toast.Action className={ui.toastAction} />
      <Toast.Close className={ui.toastClose} aria-label="Dismiss">
        <LuX />
      </Toast.Close>
    </Toast.Root>
  ));
}

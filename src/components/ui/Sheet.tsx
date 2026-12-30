import { Dialog } from '@base-ui/react/dialog';
import type { ReactElement, ReactNode } from 'react';
import { useState } from 'react';
import { LuX } from 'react-icons/lu';
import { Button, IconButton, ui } from '.';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  trigger?: ReactElement;
}

/** Bottom sheet used for every dialog in the app */
export function Sheet({ open, onOpenChange, title, children, footer, trigger }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal>
        <Dialog.Backdrop className={ui.backdrop} />
        <Dialog.Popup className={ui.sheet}>
          <div className={ui.sheetHeader}>
            <Dialog.Title>{title}</Dialog.Title>
            <IconButton label="Close" onClick={() => onOpenChange(false)}>
              <LuX />
            </IconButton>
          </div>
          <div className={ui.sheetBody}>{children}</div>
          {footer && <div className={ui.sheetFooter}>{footer}</div>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ConfirmSheetProps {
  title: string;
  description: string;
  confirmLabel: string;
  trigger: ReactElement;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmSheet({
  title,
  description,
  confirmLabel,
  trigger,
  busy,
  onConfirm,
}: ConfirmSheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      trigger={trigger}
      footer={
        <>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </>
      }
    >
      <p className={ui.muted}>{description}</p>
    </Sheet>
  );
}

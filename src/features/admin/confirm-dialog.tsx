"use client";

import { AlertDialog, Button } from "@heroui/react";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function ConfirmDialog({ title, children, confirmLabel, busy = false, error, onCancel, onConfirm }: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return <AlertDialog>
    <AlertDialog.Backdrop isOpen onOpenChange={(open) => { if (!open && !busy) onCancel(); }} isKeyboardDismissDisabled={busy}>
      <AlertDialog.Container size="sm" placement="center">
        <AlertDialog.Dialog>
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger"><TriangleAlert aria-hidden size={22} /></AlertDialog.Icon>
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>{children}{error && <p role="alert" className="error">{error}</p>}</AlertDialog.Body>
          <AlertDialog.Footer>
            <Button autoFocus variant="secondary" isDisabled={busy} onPress={onCancel}>انصراف</Button>
            <Button variant="danger" isDisabled={busy} onPress={onConfirm}>{busy ? "در حال انجام…" : confirmLabel}</Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  </AlertDialog>;
}

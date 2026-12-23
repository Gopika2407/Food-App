import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'dangerSolid',
  busy = false,
  inputLabel = '',
  inputPlaceholder = '',
  defaultInputValue = '',
}) {
  const [reason, setReason] = useState(defaultInputValue);

  const handleConfirm = (e) => {
    e?.preventDefault();
    onConfirm(inputLabel ? reason : undefined);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#F2A65A]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-sm text-[#718078] leading-relaxed">{message}</p>
        </div>

        {inputLabel && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
              {inputLabel}
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={inputPlaceholder}
              className="foodloop-input px-3.5 py-2.5 text-sm"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant={variant} size="sm" loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

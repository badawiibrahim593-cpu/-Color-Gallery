import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { t } from '../i18n/translations';
import { Language } from '../types/catalog';

interface ConfirmDialogProps {
  lang: Language;
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  lang,
  open,
  title,
  message,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  const copy = t(lang);

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirmTitle"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#F8F5EE] p-6 text-[#1D2730] shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 id="confirmTitle" className="text-base font-extrabold text-[#16212A]">
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {copy.actions.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-xl bg-rose-700 px-4 text-xs font-bold text-white hover:bg-rose-800"
          >
            {copy.actions.confirm}
          </button>
        </div>
      </div>
    </div>
  );
};

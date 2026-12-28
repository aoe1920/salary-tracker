import React from 'react';
import { SheetModal } from '@/components/ui/primitives';

export function AvatarPickerModal({ open, onClose, hasAvatar, txt, onPickFile, onRemove }) {
  return (
    <SheetModal open={open} onClose={onClose} align="bottom">
      <div className="flex flex-col gap-2.5">
        <label className="min-h-[46px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]">
          <span>{txt.takePhoto}</span>
          <input
            type="file"
            accept="image/*"
            capture="user"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onPickFile(file);
            }}
          />
        </label>
        <label className="min-h-[46px] px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]">
          <span>{txt.uploadPhoto}</span>
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onPickFile(file);
            }}
          />
        </label>
        {hasAvatar && (
          <button
            type="button"
            onClick={onRemove}
            className="min-h-[44px] px-4 rounded-full bg-error text-surface text-[13px] font-semibold inline-flex items-center justify-center cursor-pointer hover:opacity-90 active:scale-[0.98]"
          >
            <span>{txt.removePhoto}</span>
          </button>
        )}
      </div>
    </SheetModal>
  );
}

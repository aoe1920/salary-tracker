import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BottomSheet, Button, Input, Label } from '@/components/ui/primitives';
import { formatIsoToDisplay, parseSmartDate } from '@/lib/calculator';
import { getText } from '@/lib/i18n';
import type { AppSettings, Week } from '@/lib/types';

interface EditWeekSheetProps {
  open: boolean;
  week: Week;
  settings: AppSettings;
  onClose: () => void;
  onSave: (name: string, startDate: string) => void;
  onDelete: () => void;
}

export function EditWeekSheet({ open, week, settings, onClose, onSave, onDelete }: EditWeekSheetProps) {
  const txt = getText(settings.language);
  const [name, setName] = useState(week.name);
  const [dateText, setDateText] = useState(formatIsoToDisplay(week.startDate));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(week.name);
    setDateText(formatIsoToDisplay(week.startDate));
    setError('');
  }, [open, week]);

  const handleSave = () => {
    const cleanName = name.trim();
    const parsedDate = parseSmartDate(dateText);
    if (!cleanName) {
      setError(txt.weekName);
      return;
    }
    if (!parsedDate) {
      setError('DD/MM/YYYY');
      return;
    }
    onSave(cleanName, parsedDate);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={txt.editWeek}
      closeLabel={txt.close}
      footer={
        <div className="flex items-center gap-2">
          <Button variant="danger" size="icon" className="w-11 h-11 shrink-0" onClick={onDelete} aria-label={txt.delete}>
            <Trash2 className="w-4 h-4" />
          </Button>
          <Button variant="primary" size="md" className="flex-1" onClick={handleSave}>
            {txt.save}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="week-name">{txt.weekName}</Label>
          <Input id="week-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="week-start">{txt.weekStart}</Label>
          <Input
            id="week-start"
            inputMode="numeric"
            className="font-mono tabular-nums"
            value={dateText}
            onChange={(e) => setDateText(e.target.value)}
            placeholder="14/12/2026"
          />
        </div>

        {error ? <p className="text-[12px] font-medium text-[var(--error)]">{error}</p> : null}
      </div>
    </BottomSheet>
  );
}

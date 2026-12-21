import { Info } from 'lucide-react';

export function PreviewNotice({ message = 'Frontend preview using realistic sample data. Changes stay in memory only and reset on refresh.' }) {
  return (
    <div className="glass-tile flex items-start gap-2.5 rounded-2xl px-4 py-2.5 text-xs text-[#43544B]">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#27894A]" />
      <span>{message}</span>
    </div>
  );
}

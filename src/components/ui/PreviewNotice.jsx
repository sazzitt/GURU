import { Info } from 'lucide-react';

export function PreviewNotice({ message = 'Frontend preview using realistic sample data. Changes stay in memory only and reset on refresh.' }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#E5EAE7] bg-[#F4F7F5] px-3.5 py-2.5 text-xs text-[#54635B]">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3D8E66]" />
      <span>{message}</span>
    </div>
  );
}

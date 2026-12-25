import { Check } from 'lucide-react';

export function CheckboxRow({ checked, onToggle, label, sublabel, trailing }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex w-full items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left backdrop-blur-md transition-all duration-150 cursor-pointer ${
        checked
          ? 'border-[#7CF0A6]/42 bg-[#289652]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
          : 'border-white/24 bg-[#101E17]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-white/30 hover:bg-white/14'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
          checked
            ? 'border-[#2E9E55] bg-gradient-to-br from-[#37B562] to-[#27894A] text-white shadow-[0_2px_8px_rgba(39,137,74,0.4)]'
            : 'border-white/48 bg-white/10 group-hover:border-[#7CF0A6]'
        }`}
      >
        {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium leading-snug transition-colors ${
            checked ? 'text-white/60 line-through decoration-white/45' : 'text-white'
          }`}
        >
          {label}
        </p>
        {sublabel && <p className="mt-0.5 text-xs text-white/72">{sublabel}</p>}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </button>
  );
}

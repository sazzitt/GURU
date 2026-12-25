import { Check } from 'lucide-react';

export function CheckboxRow({ checked, onToggle, label, sublabel, trailing }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex w-full items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left backdrop-blur-md transition-all duration-150 cursor-pointer ${
        checked
          ? 'border-white/58 bg-[#E6F8ED]/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]'
          : 'border-white/46 bg-white/24 shadow-[inset_0_1px_0_rgba(255,255,255,0.58)] hover:border-white/75 hover:bg-white/42'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
          checked
            ? 'border-[#2E9E55] bg-gradient-to-br from-[#37B562] to-[#27894A] text-white shadow-[0_2px_8px_rgba(39,137,74,0.4)]'
            : 'border-[#B6C5BC] bg-white/70 group-hover:border-[#5BB97C]'
        }`}
      >
        {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium leading-snug transition-colors ${
            checked ? 'text-[#556B5F] line-through decoration-[#8FB29F]' : 'text-[#16201B]'
          }`}
        >
          {label}
        </p>
        {sublabel && <p className="mt-0.5 text-xs text-[#5E6E65]">{sublabel}</p>}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </button>
  );
}

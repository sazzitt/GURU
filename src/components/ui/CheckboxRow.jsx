import { Check } from 'lucide-react';

export function CheckboxRow({ checked, onToggle, label, sublabel, trailing }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex w-full items-center gap-3.5 rounded-xl border px-3.5 py-3 text-left transition-all duration-150 cursor-pointer ${
        checked
          ? 'border-[#DCEFE4] bg-[#F6FBF8]'
          : 'border-[#E8ECEA] bg-white hover:border-[#D3DDD7] hover:bg-[#FAFBF9]'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          checked
            ? 'border-[#3D8E66] bg-[#3D8E66] text-white'
            : 'border-[#CBD5CF] bg-white group-hover:border-[#8BC8A8]'
        }`}
      >
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium leading-snug transition-colors ${
            checked ? 'text-[#61756A] line-through decoration-[#A6BFB1]' : 'text-[#18211C]'
          }`}
        >
          {label}
        </p>
        {sublabel && <p className="mt-0.5 text-xs text-[#78877F]">{sublabel}</p>}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </button>
  );
}

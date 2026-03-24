const PALETTE = [
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
  '#1e293b',
  '#ffffff',
  '#000000',
  '#f8fafc',
];

type ColorPickerProps = {
  label: string;
  value: string;
  onChange: (color: string) => void;
  allowTransparent?: boolean;
};

export const ColorPicker = ({ label, value, onChange, allowTransparent = false }: ColorPickerProps) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <label className="text-sm font-medium text-[color:var(--app-text)]">{label}</label>
      {allowTransparent ? (
        <button
          className="text-xs font-medium text-[color:var(--app-text-muted)] hover:text-[color:var(--app-accent)]"
          onClick={() => onChange('')}
          type="button"
        >
          なし
        </button>
      ) : null}
    </div>
    <div className="flex flex-wrap gap-2">
      {PALETTE.map((color) => (
        <button
          key={color}
          aria-label={`${label} ${color}`}
          className={[
            'h-7 w-7 rounded-full border-2 transition',
            value.toLowerCase() === color.toLowerCase()
              ? 'border-[color:var(--app-accent)] scale-110'
              : 'border-white/70 dark:border-slate-700',
          ].join(' ')}
          onClick={() => onChange(color)}
          style={{ backgroundColor: color }}
          type="button"
        />
      ))}
    </div>
    <div className="flex items-center gap-2">
      <input
        className="field-control"
        onChange={(event) => onChange(event.target.value)}
        placeholder="#000000"
        spellCheck={false}
        type="text"
        value={value}
      />
      {!allowTransparent || value ? (
        <input
          aria-label={`${label} color input`}
          className="h-11 w-14 cursor-pointer rounded-xl border border-[color:var(--app-border)] bg-transparent p-1"
          onChange={(event) => onChange(event.target.value)}
          type="color"
          value={value || '#000000'}
        />
      ) : null}
    </div>
  </div>
);

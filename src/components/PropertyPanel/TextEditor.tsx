type TextEditorProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
};

export const TextEditor = ({ label, value, onChange, rows = 4 }: TextEditorProps) => (
  <label className="block space-y-2">
    <span className="text-sm font-medium text-[color:var(--app-text)]">{label}</span>
    <textarea
      className="field-control min-h-[96px] resize-y"
      onChange={(event) => onChange(event.target.value)}
      rows={rows}
      value={value}
    />
  </label>
);

import { PRESETS } from '../../utils/presets';

type PresetSelectorProps = {
  activeType: string | null;
  activePresetName: string | null;
  canApplyToSelection: boolean;
  onQueuePlacement: (presetName: string) => void;
  onApplyToSelection: (presetName: string) => void;
};

export const PresetSelector = ({
  activeType,
  activePresetName,
  canApplyToSelection,
  onQueuePlacement,
  onApplyToSelection,
}: PresetSelectorProps) => (
  <section className="space-y-3 rounded-3xl border border-[color:var(--app-border)] bg-white/55 p-4 dark:bg-slate-950/30">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-semibold text-[color:var(--app-text)]">プリセット</h3>
        <p className="text-xs text-[color:var(--app-text-muted)]">配置用にキューするか、選択中オブジェクトへ直接適用します。</p>
      </div>
    </div>
    <div className="space-y-2">
      {PRESETS.map((preset) => {
        const isQueued = activePresetName === preset.name;
        const typeMatches = activeType === preset.type;

        return (
          <div
            key={preset.name}
            className={[
              'rounded-2xl border p-3 transition',
              isQueued
                ? 'border-[color:var(--app-accent)] bg-teal-50/80 dark:bg-teal-950/30'
                : 'border-[color:var(--app-border)] bg-white/60 dark:bg-slate-900/40',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[color:var(--app-text)]">{preset.name}</div>
                <div className="text-xs uppercase tracking-[0.18em] text-[color:var(--app-text-muted)]">{preset.type}</div>
              </div>
              <div className="flex gap-2">
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-semibold hover:border-[color:var(--app-accent)]"
                  onClick={() => onQueuePlacement(preset.name)}
                  type="button"
                >
                  {typeMatches ? '再選択' : '配置'}
                </button>
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40 hover:border-[color:var(--app-accent)]"
                  disabled={!canApplyToSelection || !typeMatches}
                  onClick={() => onApplyToSelection(preset.name)}
                  type="button"
                >
                  適用
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </section>
);

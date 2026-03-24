import { useMemo, type ReactNode } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import type { Annotation } from '../../types/annotations';
import { PRESETS } from '../../utils/presets';
import { ColorPicker } from './ColorPicker';
import { PresetSelector } from './PresetSelector';
import { TextEditor } from './TextEditor';

type PropertyPanelProps = {
  onClose?: () => void;
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 rounded-3xl border border-[color:var(--app-border)] bg-white/55 p-4 dark:bg-slate-950/30">
    <h3 className="text-sm font-semibold text-[color:var(--app-text)]">{title}</h3>
    {children}
  </section>
);

const Field = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <label className="block space-y-2">
    <span className="text-sm font-medium text-[color:var(--app-text)]">{label}</span>
    {children}
  </label>
);

const NumberInput = ({
  value,
  onChange,
  step = 1,
  min,
}: {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
}) => (
  <input
    className="field-control"
    min={min}
    onChange={(event) => onChange(Number(event.target.value))}
    step={step}
    type="number"
    value={Number.isFinite(value) ? value : 0}
  />
);

const findPresetByName = (presetName: string) => PRESETS.find((preset) => preset.name === presetName) ?? null;

const getTypeName = (annotation: Annotation) => {
  switch (annotation.type) {
    case 'rectangle':
      return 'Rectangle';
    case 'circle':
      return 'Circle';
    case 'text':
      return 'Text';
    case 'pin':
      return 'Pin';
    case 'arrow':
      return 'Arrow';
    default: {
      const exhaustiveCheck: never = annotation;
      return exhaustiveCheck;
    }
  }
};

export const PropertyPanel = ({ onClose }: PropertyPanelProps) => {
  const annotations = useEditorStore((state) => state.project.annotations);
  const backgroundColor = useEditorStore((state) => state.project.backgroundColor);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const updateAnnotation = useEditorStore((state) => state.updateAnnotation);
  const setBackgroundColor = useEditorStore((state) => state.setBackgroundColor);
  const toggleAnnotationLock = useEditorStore((state) => state.toggleAnnotationLock);
  const setActiveTool = useEditorStore((state) => state.setActiveTool);
  const setPendingPlacementPreset = useEditorStore((state) => state.setPendingPlacementPreset);
  const applyPresetToAnnotation = useEditorStore((state) => state.applyPresetToAnnotation);
  const pendingPlacementPreset = useEditorStore((state) => state.pendingPlacementPreset);

  const selectedAnnotation = useMemo(
    () => annotations.find((annotation) => annotation.id === selectedIds[0]) ?? null,
    [annotations, selectedIds],
  );

  const updateSelected = (patch: Partial<Annotation>) => {
    if (!selectedAnnotation) {
      return;
    }

    updateAnnotation(selectedAnnotation.id, patch);
  };

  const handleQueuePreset = (presetName: string) => {
    const preset = findPresetByName(presetName);

    if (!preset) {
      return;
    }

    setPendingPlacementPreset(preset);
    setActiveTool(preset.type);
  };

  const handleApplyPreset = (presetName: string) => {
    const preset = findPresetByName(presetName);

    if (!preset || !selectedAnnotation || selectedAnnotation.type !== preset.type) {
      return;
    }

    applyPresetToAnnotation(selectedAnnotation.id, preset);
  };

  return (
    <aside className="panel-glass panel-strong flex h-full flex-col rounded-[1.75rem] p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[color:var(--app-text-muted)]">Property Panel</p>
          <h2 className="text-xl font-semibold text-[color:var(--app-text)]">
            {selectedAnnotation ? `${getTypeName(selectedAnnotation)} Settings` : 'ドキュメント設定'}
          </h2>
        </div>
        {onClose ? (
          <button
            className="rounded-full border border-[color:var(--app-border)] px-3 py-1 text-sm font-medium lg:hidden"
            onClick={onClose}
            type="button"
          >
            閉じる
          </button>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <Section title="キャンバス">
          <ColorPicker
            label="背景色"
            onChange={setBackgroundColor}
            value={backgroundColor}
          />
        </Section>

        {selectedAnnotation ? (
          <>
            <Section title="共通プロパティ">
              <div className="grid grid-cols-2 gap-3">
                <Field label="X">
                  <NumberInput
                    onChange={(value) => updateSelected({ x: value })}
                    value={selectedAnnotation.x}
                  />
                </Field>
                <Field label="Y">
                  <NumberInput
                    onChange={(value) => updateSelected({ y: value })}
                    value={selectedAnnotation.y}
                  />
                </Field>
              </div>
              <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                <span className="text-sm font-medium">ロック</span>
                <input
                  checked={selectedAnnotation.locked}
                  onChange={() => toggleAnnotationLock(selectedAnnotation.id)}
                  type="checkbox"
                />
              </label>
            </Section>

            {selectedAnnotation.type === 'rectangle' ? (
              <Section title="Rectangle">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="幅">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ width: value })}
                      value={selectedAnnotation.width}
                    />
                  </Field>
                  <Field label="高さ">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ height: value })}
                      value={selectedAnnotation.height}
                    />
                  </Field>
                  <Field label="枠線太さ">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ strokeWidth: value })}
                      value={selectedAnnotation.strokeWidth}
                    />
                  </Field>
                  <Field label="角丸">
                    <NumberInput
                      min={0}
                      onChange={(value) => updateSelected({ borderRadius: value })}
                      value={selectedAnnotation.borderRadius}
                    />
                  </Field>
                  <Field label="ラベル位置">
                    <select
                      className="field-control"
                      onChange={(event) =>
                        updateSelected({
                          labelPosition: event.target.value as typeof selectedAnnotation.labelPosition,
                        })
                      }
                      value={selectedAnnotation.labelPosition}
                    >
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="inside">Inside</option>
                    </select>
                  </Field>
                  <Field label="線種">
                    <select
                      className="field-control"
                      onChange={(event) => updateSelected({ strokeDasharray: event.target.value })}
                      value={selectedAnnotation.strokeDasharray}
                    >
                      <option value="">実線</option>
                      <option value="8 4">破線</option>
                    </select>
                  </Field>
                  <Field label="フォントサイズ">
                    <NumberInput
                      min={8}
                      onChange={(value) => updateSelected({ fontSize: value })}
                      value={selectedAnnotation.fontSize}
                    />
                  </Field>
                  <Field label="塗り透明度">
                    <input
                      className="field-control px-0"
                      max={100}
                      min={0}
                      onChange={(event) => updateSelected({ fillOpacity: Number(event.target.value) / 100 })}
                      type="range"
                      value={selectedAnnotation.fillOpacity * 100}
                    />
                  </Field>
                </div>
                <ColorPicker
                  label="枠線色"
                  onChange={(value) => updateSelected({ strokeColor: value })}
                  value={selectedAnnotation.strokeColor}
                />
                <ColorPicker
                  label="塗り色"
                  onChange={(value) => updateSelected({ fillColor: value })}
                  value={selectedAnnotation.fillColor}
                />
                <Field label="ラベル">
                  <input
                    className="field-control"
                    onChange={(event) => updateSelected({ label: event.target.value })}
                    type="text"
                    value={selectedAnnotation.label}
                  />
                </Field>
                <Field label="サブラベル">
                  <input
                    className="field-control"
                    onChange={(event) => updateSelected({ sublabel: event.target.value })}
                    type="text"
                    value={selectedAnnotation.sublabel}
                  />
                </Field>
              </Section>
            ) : null}

            {selectedAnnotation.type === 'circle' ? (
              <Section title="Circle">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="半径X">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ radiusX: value })}
                      value={selectedAnnotation.radiusX}
                    />
                  </Field>
                  <Field label="半径Y">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ radiusY: value })}
                      value={selectedAnnotation.radiusY}
                    />
                  </Field>
                  <Field label="枠線太さ">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ strokeWidth: value })}
                      value={selectedAnnotation.strokeWidth}
                    />
                  </Field>
                  <Field label="線種">
                    <select
                      className="field-control"
                      onChange={(event) => updateSelected({ strokeDasharray: event.target.value })}
                      value={selectedAnnotation.strokeDasharray}
                    >
                      <option value="">実線</option>
                      <option value="6 3">破線</option>
                    </select>
                  </Field>
                  <Field label="フォントサイズ">
                    <NumberInput
                      min={8}
                      onChange={(value) => updateSelected({ fontSize: value })}
                      value={selectedAnnotation.fontSize}
                    />
                  </Field>
                  <Field label="塗り透明度">
                    <input
                      className="field-control px-0"
                      max={100}
                      min={0}
                      onChange={(event) => updateSelected({ fillOpacity: Number(event.target.value) / 100 })}
                      type="range"
                      value={selectedAnnotation.fillOpacity * 100}
                    />
                  </Field>
                </div>
                <ColorPicker
                  label="枠線色"
                  onChange={(value) => updateSelected({ strokeColor: value })}
                  value={selectedAnnotation.strokeColor}
                />
                <ColorPicker
                  label="塗り色"
                  onChange={(value) => updateSelected({ fillColor: value })}
                  value={selectedAnnotation.fillColor}
                />
                <TextEditor
                  label="ラベル"
                  onChange={(value) => updateSelected({ label: value })}
                  rows={3}
                  value={selectedAnnotation.label}
                />
              </Section>
            ) : null}

            {selectedAnnotation.type === 'text' ? (
              <Section title="Text">
                <TextEditor
                  label="テキスト内容"
                  onChange={(value) => updateSelected({ content: value })}
                  value={selectedAnnotation.content}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="フォントサイズ">
                    <NumberInput
                      min={8}
                      onChange={(value) => updateSelected({ fontSize: value })}
                      value={selectedAnnotation.fontSize}
                    />
                  </Field>
                  <Field label="フォントウェイト">
                    <NumberInput
                      min={100}
                      onChange={(value) => updateSelected({ fontWeight: value })}
                      step={100}
                      value={selectedAnnotation.fontWeight}
                    />
                  </Field>
                  <Field label="縁取り太さ">
                    <NumberInput
                      min={0}
                      onChange={(value) => updateSelected({ textStrokeWidth: value })}
                      value={selectedAnnotation.textStrokeWidth}
                    />
                  </Field>
                  <Field label="揃え">
                    <select
                      className="field-control"
                      onChange={(event) =>
                        updateSelected({ textAlign: event.target.value as typeof selectedAnnotation.textAlign })
                      }
                      value={selectedAnnotation.textAlign}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </Field>
                </div>
                <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                  <span className="text-sm font-medium">白縁取り</span>
                  <input
                    checked={selectedAnnotation.textStroke}
                    onChange={(event) => updateSelected({ textStroke: event.target.checked })}
                    type="checkbox"
                  />
                </label>
                <ColorPicker
                  label="文字色"
                  onChange={(value) => updateSelected({ color: value })}
                  value={selectedAnnotation.color}
                />
                <ColorPicker
                  allowTransparent
                  label="背景色"
                  onChange={(value) => updateSelected({ backgroundColor: value })}
                  value={selectedAnnotation.backgroundColor}
                />
              </Section>
            ) : null}

            {selectedAnnotation.type === 'pin' ? (
              <Section title="Pin">
                <Field label="アイコン">
                  <input
                    className="field-control"
                    onChange={(event) => updateSelected({ icon: event.target.value })}
                    type="text"
                    value={selectedAnnotation.icon}
                  />
                </Field>
                <Field label="ラベル">
                  <input
                    className="field-control"
                    onChange={(event) => updateSelected({ label: event.target.value })}
                    type="text"
                    value={selectedAnnotation.label}
                  />
                </Field>
                <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                  <span className="text-sm font-medium">バッジスタイル</span>
                  <input
                    checked={selectedAnnotation.badgeStyle}
                    onChange={(event) => updateSelected({ badgeStyle: event.target.checked })}
                    type="checkbox"
                  />
                </label>
                <ColorPicker
                  label="色"
                  onChange={(value) => updateSelected({ color: value })}
                  value={selectedAnnotation.color}
                />
              </Section>
            ) : null}

            {selectedAnnotation.type === 'arrow' ? (
              <Section title="Arrow">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="終点X">
                    <NumberInput
                      onChange={(value) => updateSelected({ endX: value })}
                      value={selectedAnnotation.endX}
                    />
                  </Field>
                  <Field label="終点Y">
                    <NumberInput
                      onChange={(value) => updateSelected({ endY: value })}
                      value={selectedAnnotation.endY}
                    />
                  </Field>
                  <Field label="線太さ">
                    <NumberInput
                      min={1}
                      onChange={(value) => updateSelected({ strokeWidth: value })}
                      value={selectedAnnotation.strokeWidth}
                    />
                  </Field>
                </div>
                <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                  <span className="text-sm font-medium">矢印ヘッド</span>
                  <input
                    checked={selectedAnnotation.arrowHead}
                    onChange={(event) => updateSelected({ arrowHead: event.target.checked })}
                    type="checkbox"
                  />
                </label>
                <Field label="ラベル">
                  <input
                    className="field-control"
                    onChange={(event) => updateSelected({ label: event.target.value })}
                    type="text"
                    value={selectedAnnotation.label}
                  />
                </Field>
                <ColorPicker
                  label="線色"
                  onChange={(value) => updateSelected({ strokeColor: value })}
                  value={selectedAnnotation.strokeColor}
                />
              </Section>
            ) : null}
          </>
        ) : (
          <Section title="ヒント">
            <p className="text-sm leading-6 text-[color:var(--app-text-muted)]">
              オブジェクトを選択すると、位置や色、ラベルなどの編集項目がここに表示されます。
            </p>
          </Section>
        )}

        <PresetSelector
          activePresetName={pendingPlacementPreset?.name ?? null}
          activeType={selectedAnnotation?.type ?? null}
          canApplyToSelection={Boolean(selectedAnnotation)}
          onApplyToSelection={handleApplyPreset}
          onQueuePlacement={handleQueuePreset}
        />
      </div>
    </aside>
  );
};

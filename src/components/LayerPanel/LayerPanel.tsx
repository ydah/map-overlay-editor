import { useMemo, useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import type { Annotation } from '../../types/annotations';
import { sortAnnotations } from '../../utils/geometry';

type LayerPanelProps = {
  onClose?: () => void;
};

const typeLabelMap: Record<Annotation['type'], string> = {
  rectangle: '□',
  circle: '○',
  text: 'T',
  pin: '📍',
  arrow: '→',
};

const getPreviewLabel = (annotation: Annotation) => {
  switch (annotation.type) {
    case 'rectangle':
      return annotation.label || 'Rectangle';
    case 'circle':
      return annotation.label.split('\n')[0] || 'Circle';
    case 'text':
      return annotation.content.split('\n')[0] || 'Text';
    case 'pin':
      return annotation.label || 'Pin';
    case 'arrow':
      return annotation.label || 'Arrow';
    default: {
      const exhaustiveCheck: never = annotation;
      return exhaustiveCheck;
    }
  }
};

export const LayerPanel = ({ onClose }: LayerPanelProps) => {
  const annotations = useEditorStore((state) => state.project.annotations);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const setSelectedIds = useEditorStore((state) => state.setSelectedIds);
  const setActiveTool = useEditorStore((state) => state.setActiveTool);
  const toggleAnnotationVisibility = useEditorStore((state) => state.toggleAnnotationVisibility);
  const toggleAnnotationLock = useEditorStore((state) => state.toggleAnnotationLock);
  const duplicateAnnotation = useEditorStore((state) => state.duplicateAnnotation);
  const deleteAnnotation = useEditorStore((state) => state.deleteAnnotation);
  const moveLayerToEdge = useEditorStore((state) => state.moveLayerToEdge);
  const reorderLayer = useEditorStore((state) => state.reorderLayer);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const orderedAnnotations = useMemo(() => sortAnnotations(annotations).reverse(), [annotations]);

  return (
    <aside className="panel-glass panel-strong flex h-full flex-col rounded-[1.75rem] p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[color:var(--app-text-muted)]">Layer Panel</p>
          <h2 className="text-xl font-semibold text-[color:var(--app-text)]">レイヤー</h2>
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

      <div className="space-y-2 overflow-y-auto pr-1">
        {orderedAnnotations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[color:var(--app-border)] px-4 py-6 text-sm text-[color:var(--app-text-muted)]">
            まだ注釈はありません。ツールを選んでキャンバスをクリックしてください。
          </div>
        ) : null}

        {orderedAnnotations.map((annotation) => {
          const isSelected = selectedIds.includes(annotation.id);

          return (
            <div
              key={annotation.id}
              className={[
                'rounded-3xl border p-3 transition',
                isSelected
                  ? 'border-[color:var(--app-accent)] bg-teal-50/80 dark:bg-teal-950/30'
                  : 'border-[color:var(--app-border)] bg-white/60 dark:bg-slate-900/40',
                draggingId === annotation.id ? 'opacity-50' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              draggable
              onClick={() => {
                setSelectedIds([annotation.id]);
                setActiveTool('select');
              }}
              onDragEnd={() => setDraggingId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDragStart={(event) => {
                setDraggingId(annotation.id);
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', annotation.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const sourceId = event.dataTransfer.getData('text/plain');

                if (sourceId) {
                  reorderLayer(sourceId, annotation.id);
                }

                setDraggingId(null);
              }}
              role="button"
              tabIndex={0}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[color:var(--app-text)]">
                    <span>{typeLabelMap[annotation.type]}</span>
                    <span className="truncate">{getPreviewLabel(annotation)}</span>
                  </div>
                  <div className="text-xs text-[color:var(--app-text-muted)]">
                    z-index {annotation.zIndex} · {annotation.type}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    className="rounded-full border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleAnnotationVisibility(annotation.id);
                    }}
                    type="button"
                  >
                    {annotation.visible ? '表示' : '非表示'}
                  </button>
                  <button
                    className="rounded-full border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleAnnotationLock(annotation.id);
                    }}
                    type="button"
                  >
                    {annotation.locked ? 'Lock' : 'Unlock'}
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium"
                  onClick={(event) => {
                    event.stopPropagation();
                    duplicateAnnotation(annotation.id);
                  }}
                  type="button"
                >
                  複製
                </button>
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium"
                  onClick={(event) => {
                    event.stopPropagation();
                    moveLayerToEdge(annotation.id, 'front');
                  }}
                  type="button"
                >
                  前面へ
                </button>
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium"
                  onClick={(event) => {
                    event.stopPropagation();
                    moveLayerToEdge(annotation.id, 'back');
                  }}
                  type="button"
                >
                  背面へ
                </button>
                <button
                  className="rounded-xl border border-[color:var(--app-border)] px-2 py-1 text-xs font-medium text-[color:var(--app-danger)]"
                  onClick={(event) => {
                    event.stopPropagation();
                    deleteAnnotation(annotation.id);
                  }}
                  type="button"
                >
                  削除
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};

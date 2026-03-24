import { useMemo, type JSX } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import type { EditorTool } from '../../types/annotations';
import { ToolButton } from './ToolButton';

type ToolbarProps = {
  onOpenExport: () => void;
  onImportJson: () => void;
  onNewProject: () => void;
  onFitView: () => void;
  onOpenLayers: () => void;
  onOpenProperties: () => void;
};

const Icon = ({ path, viewBox = '0 0 24 24' }: { path: string; viewBox?: string }) => (
  <svg
    aria-hidden="true"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.8"
    viewBox={viewBox}
  >
    <path d={path} />
  </svg>
);

const TOOL_CONFIG: Array<{ tool: EditorTool; label: string; icon: JSX.Element; description: string }> = [
  {
    tool: 'select',
    label: 'Select',
    icon: <Icon path="M5 4l8.5 16 1.8-6.1 5.7-1.7L5 4Z" />,
    description: 'オブジェクトを選択して移動します',
  },
  {
    tool: 'rectangle',
    label: 'Rectangle',
    icon: <Icon path="M4 6h16v12H4z" />,
    description: '四角エリアを配置します',
  },
  {
    tool: 'circle',
    label: 'Circle',
    icon: <Icon path="M12 5a7 7 0 1 1 0 14a7 7 0 0 1 0-14Z" />,
    description: '楕円エリアを配置します',
  },
  {
    tool: 'text',
    label: 'Text',
    icon: <Icon path="M5 7h14M12 7v10" />,
    description: 'テキストラベルを配置します',
  },
  {
    tool: 'pin',
    label: 'Pin',
    icon: <Icon path="M12 21s5-4.8 5-9a5 5 0 1 0-10 0c0 4.2 5 9 5 9Z M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3Z" />,
    description: 'ピンマーカーを配置します',
  },
  {
    tool: 'arrow',
    label: 'Arrow',
    icon: <Icon path="M5 18L19 6M11 6h8v8" />,
    description: '矢印や線を配置します',
  },
];

const ACTION_ICON = {
  undo: <Icon path="M9 7H5v4 M5 11a8 8 0 1 0 2.3-5.7L5 7" />,
  redo: <Icon path="M15 7h4v4 M19 11a8 8 0 1 1-2.3-5.7L19 7" />,
  export: <Icon path="M12 3v12 M7 10l5 5 5-5 M5 21h14" />,
  import: <Icon path="M12 21V9 M7 14l5-5 5 5 M5 3h14" />,
  fit: <Icon path="M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5" />,
  newProject: <Icon path="M12 5v14 M5 12h14" />,
  layers: <Icon path="M12 4l8 4-8 4-8-4 8-4Zm8 8-8 4-8-4m16 4-8 4-8-4" />,
  properties: <Icon path="M4 7h16 M7 12h10 M10 17h4" />,
};

export const Toolbar = ({
  onOpenExport,
  onImportJson,
  onNewProject,
  onFitView,
  onOpenLayers,
  onOpenProperties,
}: ToolbarProps) => {
  const activeTool = useEditorStore((state) => state.activeTool);
  const setActiveTool = useEditorStore((state) => state.setActiveTool);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const historyIndex = useEditorStore((state) => state.historyIndex);
  const historyLength = useEditorStore((state) => state.history.length);

  const historyState = useMemo(
    () => ({
      canUndo: historyIndex > 0,
      canRedo: historyIndex < historyLength - 1,
    }),
    [historyIndex, historyLength],
  );

  return (
    <header className="panel-glass panel-strong rounded-[1.75rem] px-4 py-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2">
          {TOOL_CONFIG.map((tool) => (
            <ToolButton
              key={tool.tool}
              active={activeTool === tool.tool}
              aria-label={tool.description}
              icon={tool.icon}
              label={tool.label}
              onClick={() => setActiveTool(tool.tool)}
              title={tool.description}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            aria-label="レイヤーパネルを開く"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold lg:hidden dark:bg-slate-900/60"
            onClick={onOpenLayers}
            title="レイヤーパネル"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.layers}
              Layers
            </span>
          </button>
          <button
            aria-label="プロパティパネルを開く"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold lg:hidden dark:bg-slate-900/60"
            onClick={onOpenProperties}
            title="プロパティパネル"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.properties}
              Props
            </span>
          </button>
          <button
            aria-label="操作を元に戻す"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-900/60"
            disabled={!historyState.canUndo}
            onClick={undo}
            title="Undo"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.undo}
              Undo
            </span>
          </button>
          <button
            aria-label="操作をやり直す"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-900/60"
            disabled={!historyState.canRedo}
            onClick={redo}
            title="Redo"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.redo}
              Redo
            </span>
          </button>
          <button
            aria-label="キャンバスを画面に合わせる"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold dark:bg-slate-900/60"
            onClick={onFitView}
            title="Fit to view"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.fit}
              Fit
            </span>
          </button>
          <button
            aria-label="新規プロジェクトを作成"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold dark:bg-slate-900/60"
            onClick={onNewProject}
            title="新規プロジェクト"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.newProject}
              New
            </span>
          </button>
          <button
            aria-label="JSONファイルを読み込む"
            className="rounded-2xl border border-[color:var(--app-border)] bg-white/60 px-3 py-2 text-sm font-semibold dark:bg-slate-900/60"
            onClick={onImportJson}
            title="Load JSON"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.import}
              Load
            </span>
          </button>
          <button
            aria-label="書き出しダイアログを開く"
            className="rounded-2xl border border-transparent bg-[var(--app-accent)] px-3 py-2 text-sm font-semibold text-white shadow-lg shadow-teal-900/20"
            onClick={onOpenExport}
            title="Export"
            type="button"
          >
            <span className="flex items-center gap-2">
              {ACTION_ICON.export}
              Export
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

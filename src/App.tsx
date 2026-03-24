import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CanvasView, type CanvasViewHandle } from './components/Canvas/CanvasView';
import { ExportDialog } from './components/ExportDialog/ExportDialog';
import { LayerPanel } from './components/LayerPanel/LayerPanel';
import { PropertyPanel } from './components/PropertyPanel/PropertyPanel';
import { Toolbar } from './components/Toolbar/Toolbar';
import { useKeyboard } from './hooks/useKeyboard';
import { useEditorStore } from './store/useEditorStore';
import { exportProjectJson, parseImportedProject } from './utils/exportJson';
import { clearWorkspaceSnapshot, loadWorkspaceSnapshot, saveWorkspaceSnapshot } from './utils/storage';

const Drawer = ({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) => (
  <div
    className="fixed inset-0 z-40 bg-slate-950/50 p-3 backdrop-blur-sm lg:hidden"
    onClick={onClose}
    role="presentation"
  >
    <div
      className="h-full"
      onClick={(event) => event.stopPropagation()}
      role="presentation"
    >
      {children}
    </div>
  </div>
);

const App = () => {
  useKeyboard();

  const project = useEditorStore((state) => state.project);
  const backgroundImage = useEditorStore((state) => state.backgroundImage);
  const zoom = useEditorStore((state) => state.zoom);
  const isHydrated = useEditorStore((state) => state.isHydrated);
  const loadWorkspace = useEditorStore((state) => state.loadWorkspace);
  const setHydrated = useEditorStore((state) => state.setHydrated);
  const createNewProject = useEditorStore((state) => state.createNewProject);
  const importProject = useEditorStore((state) => state.importProject);
  const exportProject = useEditorStore((state) => state.exportProject);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'layers' | 'properties' | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const canvasRef = useRef<CanvasViewHandle | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isHydrated) {
      return;
    }

    const snapshot = loadWorkspaceSnapshot();

    if (!snapshot) {
      setHydrated(true);
      return;
    }

    const shouldRestore = window.confirm('前回の作業内容が見つかりました。復元しますか？');

    if (shouldRestore) {
      loadWorkspace(snapshot);
    } else {
      clearWorkspaceSnapshot();
      createNewProject();
    }
  }, [createNewProject, isHydrated, loadWorkspace, setHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      saveWorkspaceSnapshot({
        project,
        backgroundImage,
      });
    }, 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [backgroundImage, isHydrated, project]);

  const handleNewProject = () => {
    const hasContent = Boolean(backgroundImage) || project.annotations.length > 0;

    if (hasContent && !window.confirm('現在の編集内容を破棄して新規プロジェクトを開始しますか？')) {
      return;
    }

    clearWorkspaceSnapshot();
    createNewProject();
    requestAnimationFrame(() => canvasRef.current?.fitToContent());
  };

  const handleImportJson = async (file: File | null) => {
    if (!file) {
      return;
    }

    try {
      setImportError(null);
      const importedProject = await parseImportedProject(file);
      importProject(importedProject);
      requestAnimationFrame(() => canvasRef.current?.fitToContent());
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'JSON の読み込みに失敗しました。');
    }
  };

  return (
    <div className="app-shell p-3 md:p-4 lg:p-5">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1700px] flex-col gap-4">
        <Toolbar
          onFitView={() => canvasRef.current?.fitToContent()}
          onImportJson={() => importInputRef.current?.click()}
          onNewProject={handleNewProject}
          onOpenExport={() => setIsExportOpen(true)}
          onOpenLayers={() => setMobilePanel('layers')}
          onOpenProperties={() => setMobilePanel('properties')}
        />

        {importError ? (
          <div className="rounded-2xl bg-red-500/90 px-4 py-3 text-sm font-medium text-white">{importError}</div>
        ) : null}

        <main className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[20rem,minmax(0,1fr),22rem]">
          <div className="hidden lg:block">
            <LayerPanel />
          </div>

          <CanvasView ref={canvasRef} />

          <div className="hidden lg:block">
            <PropertyPanel />
          </div>
        </main>

        <footer className="panel-glass panel-muted flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] px-4 py-3 text-sm text-[color:var(--app-text-muted)]">
          <div>Zoom {Math.round(zoom * 100)}%</div>
          <div>
            Canvas {project.canvasWidth} × {project.canvasHeight}
          </div>
          <div>{project.annotations.length} annotations</div>
        </footer>
      </div>

      {mobilePanel === 'layers' ? (
        <Drawer onClose={() => setMobilePanel(null)}>
          <LayerPanel onClose={() => setMobilePanel(null)} />
        </Drawer>
      ) : null}

      {mobilePanel === 'properties' ? (
        <Drawer onClose={() => setMobilePanel(null)}>
          <PropertyPanel onClose={() => setMobilePanel(null)} />
        </Drawer>
      ) : null}

      <ExportDialog
        backgroundColor={project.backgroundColor}
        exportNode={canvasRef.current?.getExportNode() ?? null}
        onClose={() => setIsExportOpen(false)}
        onExportJson={() => exportProjectJson(exportProject())}
        open={isExportOpen}
      />

      <input
        accept="application/json"
        className="sr-only"
        onChange={(event) => {
          void handleImportJson(event.target.files?.[0] ?? null);
          event.target.value = '';
        }}
        ref={importInputRef}
        type="file"
      />
    </div>
  );
};

export default App;

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type React from 'react';
import { useDrag } from '../../hooks/useDrag';
import { useResize } from '../../hooks/useResize';
import { useZoom } from '../../hooks/useZoom';
import { useEditorStore } from '../../store/useEditorStore';
import { createAnnotation, type Annotation, type AnnotationType } from '../../types/annotations';
import {
  moveAnnotation,
  resizeAnnotation,
  screenToCanvasPoint,
  sortAnnotations,
  type ResizeHandle,
} from '../../utils/geometry';
import { ObjectRenderer } from './ObjectRenderer';
import { SelectionHandles } from './SelectionHandles';

export type CanvasViewHandle = {
  fitToContent: () => void;
  getExportNode: () => HTMLElement | null;
};

const readImageDimensions = (dataUrl: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };
    image.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    image.src = dataUrl;
  });

const readImageFile = async (file: File) => {
  const supportedTypes = ['image/png', 'image/jpeg', 'image/webp'];

  if (!supportedTypes.includes(file.type)) {
    throw new Error('PNG / JPG / WebP 画像のみ読み込めます。');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    reader.readAsDataURL(file);
  });
  const dimensions = await readImageDimensions(dataUrl);

  return {
    dataUrl,
    dimensions,
  };
};

type SceneProps = {
  annotations: Annotation[];
  backgroundColor: string;
  backgroundImage: string | null;
  canvasHeight: number;
  canvasWidth: number;
  selectedId: string | null;
  markerPrefix: string;
  onObjectPointerDown?: (event: React.PointerEvent<SVGGElement>, annotation: Annotation) => void;
  onHandlePointerDown?: (event: React.PointerEvent<SVGRectElement>, annotation: Annotation, handle: ResizeHandle) => void;
  zoom?: number;
};

const SceneContents = ({
  annotations,
  backgroundColor,
  backgroundImage,
  canvasHeight,
  canvasWidth,
  selectedId,
  markerPrefix,
  onObjectPointerDown,
  onHandlePointerDown,
  zoom = 1,
}: SceneProps) => (
  <>
    <rect
      fill={backgroundColor}
      height={canvasHeight}
      pointerEvents="none"
      width={canvasWidth}
      x={0}
      y={0}
    />
    {backgroundImage ? (
      <image
        height={canvasHeight}
        href={backgroundImage}
        pointerEvents="none"
        preserveAspectRatio="xMidYMid meet"
        width={canvasWidth}
        x={0}
        y={0}
      />
    ) : null}
    {annotations.map((annotation) => (
      <g key={annotation.id}>
        <ObjectRenderer
          annotation={annotation}
          markerPrefix={markerPrefix}
          onPointerDown={onObjectPointerDown ?? (() => undefined)}
        />
        {selectedId === annotation.id && onHandlePointerDown ? (
          <SelectionHandles
            annotation={annotation}
            onHandlePointerDown={(event, handle) => onHandlePointerDown(event, annotation, handle)}
            zoom={zoom}
          />
        ) : null}
      </g>
    ))}
  </>
);

export const CanvasView = forwardRef<CanvasViewHandle>((_, ref) => {
  const project = useEditorStore((state) => state.project);
  const backgroundImage = useEditorStore((state) => state.backgroundImage);
  const activeTool = useEditorStore((state) => state.activeTool);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const pendingPlacementPreset = useEditorStore((state) => state.pendingPlacementPreset);
  const zoom = useEditorStore((state) => state.zoom);
  const panX = useEditorStore((state) => state.panX);
  const panY = useEditorStore((state) => state.panY);
  const addAnnotation = useEditorStore((state) => state.addAnnotation);
  const replaceAnnotation = useEditorStore((state) => state.replaceAnnotation);
  const commitHistory = useEditorStore((state) => state.commitHistory);
  const setSelectedIds = useEditorStore((state) => state.setSelectedIds);
  const clearSelection = useEditorStore((state) => state.clearSelection);
  const setActiveTool = useEditorStore((state) => state.setActiveTool);
  const setBackgroundImage = useEditorStore((state) => state.setBackgroundImage);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const { handleWheel, handlePointerDown, fitToViewport } = useZoom({
    containerRef,
    contentHeight: project.canvasHeight,
    contentWidth: project.canvasWidth,
  });
  const { startDrag } = useDrag();
  const { startResize } = useResize();
  const selectedId = selectedIds[0] ?? null;
  const orderedAnnotations = useMemo(() => sortAnnotations(project.annotations), [project.annotations]);
  const fitSignatureRef = useRef<string | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      fitToContent: fitToViewport,
      getExportNode: () => exportNodeRef.current,
    }),
    [fitToViewport],
  );

  useEffect(() => {
    const signature = `${backgroundImage ?? 'blank'}:${project.canvasWidth}x${project.canvasHeight}`;

    if (fitSignatureRef.current === signature) {
      return;
    }

    fitSignatureRef.current = signature;
    requestAnimationFrame(() => fitToViewport());
  }, [backgroundImage, fitToViewport, project.canvasHeight, project.canvasWidth]);

  const placeAnnotation = (event: React.PointerEvent<SVGSVGElement | SVGRectElement>) => {
    if (activeTool === 'select' || !svgRef.current || event.button !== 0) {
      return;
    }

    const point = screenToCanvasPoint(event.clientX, event.clientY, svgRef.current, zoom, panX, panY);
    const nextZIndex = project.annotations.length;
    const annotationType = activeTool as AnnotationType;
    const annotation = createAnnotation(
      annotationType,
      point.x,
      point.y,
      nextZIndex,
      (pendingPlacementPreset?.type === annotationType ? pendingPlacementPreset.props : {}) as never,
    );

    if (annotation.type === 'rectangle') {
      annotation.x -= annotation.width / 2;
      annotation.y -= annotation.height / 2;
    }

    addAnnotation(annotation);
  };

  const handleCanvasPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    handlePointerDown(event);

    if (event.button !== 0) {
      return;
    }

    if (activeTool !== 'select') {
      placeAnnotation(event);
      return;
    }

    const target = event.target;

    if (
      target === event.currentTarget ||
      (target instanceof SVGRectElement && target.dataset.canvasHit === 'true')
    ) {
      clearSelection();
      setActiveTool('select');
    }
  };

  const handleObjectPointerDown = (event: React.PointerEvent<SVGGElement>, annotation: Annotation) => {
    if (event.button !== 0) {
      return;
    }

    if (activeTool !== 'select') {
      return;
    }

    setSelectedIds([annotation.id]);
    setActiveTool('select');

    if (annotation.locked || !svgRef.current) {
      return;
    }

    const origin = screenToCanvasPoint(event.clientX, event.clientY, svgRef.current, zoom, panX, panY);
    const baseAnnotation = annotation;

    startDrag(event, {
      onMove: (nativeEvent) => {
        if (!svgRef.current) {
          return;
        }

        const point = screenToCanvasPoint(nativeEvent.clientX, nativeEvent.clientY, svgRef.current, zoom, panX, panY);
        replaceAnnotation(annotation.id, moveAnnotation(baseAnnotation, {
          x: point.x - origin.x,
          y: point.y - origin.y,
        }), {
          recordHistory: false,
        });
      },
      onEnd: () => {
        commitHistory();
      },
    });
  };

  const handleSelectionHandlePointerDown = (
    event: React.PointerEvent<SVGRectElement>,
    annotation: Annotation,
    handle: ResizeHandle,
  ) => {
    if (annotation.locked || !svgRef.current) {
      return;
    }

    const origin = screenToCanvasPoint(event.clientX, event.clientY, svgRef.current, zoom, panX, panY);
    const baseAnnotation = annotation;

    startResize(event, {
      onMove: (nativeEvent) => {
        if (!svgRef.current) {
          return;
        }

        const point = screenToCanvasPoint(nativeEvent.clientX, nativeEvent.clientY, svgRef.current, zoom, panX, panY);
        replaceAnnotation(annotation.id, resizeAnnotation(baseAnnotation, handle, {
          x: point.x - origin.x,
          y: point.y - origin.y,
        }), {
          recordHistory: false,
        });
      },
      onEnd: () => {
        commitHistory();
      },
    });
  };

  const handleImageFiles = async (files: FileList | null) => {
    const file = files?.[0];

    if (!file) {
      return;
    }

    try {
      setCanvasError(null);
      const image = await readImageFile(file);
      setBackgroundImage(image.dataUrl, image.dimensions);
    } catch (error) {
      setCanvasError(error instanceof Error ? error.message : '画像を読み込めませんでした。');
    }
  };

  return (
    <section className="panel-glass panel-strong relative flex h-[calc(100vh-13rem)] min-h-[560px] flex-col rounded-[1.75rem] p-4 lg:min-h-[680px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-[color:var(--app-text-muted)]">Canvas</p>
          <h2 className="text-xl font-semibold text-[color:var(--app-text)]">編集キャンバス</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded-2xl border border-[color:var(--app-border)] px-3 py-2 text-sm font-semibold"
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            背景画像
          </button>
          <button
            className="rounded-2xl border border-[color:var(--app-border)] px-3 py-2 text-sm font-semibold"
            onClick={fitToViewport}
            type="button"
          >
            画面に合わせる
          </button>
        </div>
      </div>

      <div
        className="relative flex-1 overflow-hidden rounded-[1.5rem] border border-[color:var(--app-border)] bg-[color:var(--canvas-bg)]"
        onDragLeave={() => setIsDragOver(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragOver(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragOver(false);
          void handleImageFiles(event.dataTransfer.files);
        }}
        ref={containerRef}
      >
        <div className="canvas-grid absolute inset-0 opacity-45" />
        {isDragOver ? <div className="drag-overlay" /> : null}
        {canvasError ? (
          <div className="absolute left-4 top-4 z-20 rounded-2xl bg-red-500/90 px-3 py-2 text-sm font-medium text-white">
            {canvasError}
          </div>
        ) : null}

        {!backgroundImage && orderedAnnotations.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-8 text-center">
            <div className="max-w-md rounded-[2rem] border border-dashed border-[color:var(--app-border)] bg-white/75 px-8 py-10 shadow-2xl shadow-stone-300/20 dark:bg-slate-950/40">
              <p className="text-xs uppercase tracking-[0.3em] text-[color:var(--app-text-muted)]">Start Here</p>
              <h3 className="mt-2 text-2xl font-semibold text-[color:var(--app-text)]">
                画像をドロップするか、ツールを選択して開始
              </h3>
              <p className="mt-3 text-sm leading-6 text-[color:var(--app-text-muted)]">
                PNG / JPG / WebP を読み込み、SVG ベースで注釈を重ねて PNG と JSON に書き出せます。
              </p>
            </div>
          </div>
        ) : null}

        <svg
          className="relative z-0 h-full w-full touch-none"
          onPointerDown={handleCanvasPointerDown}
          onWheel={handleWheel}
          ref={svgRef}
        >
          <g transform={`translate(${panX} ${panY}) scale(${zoom})`}>
            <rect
              data-canvas-hit="true"
              fill={project.backgroundColor}
              height={project.canvasHeight}
              width={project.canvasWidth}
              x={0}
              y={0}
            />
            <SceneContents
              annotations={orderedAnnotations}
              backgroundColor={project.backgroundColor}
              backgroundImage={backgroundImage}
              canvasHeight={project.canvasHeight}
              canvasWidth={project.canvasWidth}
              markerPrefix="canvas"
              onHandlePointerDown={handleSelectionHandlePointerDown}
              onObjectPointerDown={handleObjectPointerDown}
              selectedId={selectedId}
              zoom={zoom}
            />
          </g>
        </svg>

        <input
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(event) => {
            void handleImageFiles(event.target.files);
            event.target.value = '';
          }}
          ref={fileInputRef}
          type="file"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[99999px] top-0"
      >
        <div
          ref={exportNodeRef}
          style={{
            width: project.canvasWidth,
            height: project.canvasHeight,
          }}
        >
          <svg
            height={project.canvasHeight}
            viewBox={`0 0 ${project.canvasWidth} ${project.canvasHeight}`}
            width={project.canvasWidth}
            xmlns="http://www.w3.org/2000/svg"
          >
            <SceneContents
              annotations={orderedAnnotations}
              backgroundColor={project.backgroundColor}
              backgroundImage={backgroundImage}
              canvasHeight={project.canvasHeight}
              canvasWidth={project.canvasWidth}
              markerPrefix="export"
              selectedId={null}
            />
          </svg>
        </div>
      </div>
    </section>
  );
});

CanvasView.displayName = 'CanvasView';

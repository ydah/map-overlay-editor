import { useCallback, type PointerEvent as ReactPointerEvent, type RefObject, type WheelEvent } from 'react';
import { useEditorStore } from '../store/useEditorStore';
import { clamp } from '../utils/geometry';
import { useDrag } from './useDrag';

type UseZoomOptions = {
  containerRef: RefObject<HTMLDivElement | null>;
  contentWidth: number;
  contentHeight: number;
};

export const useZoom = ({ containerRef, contentWidth, contentHeight }: UseZoomOptions) => {
  const zoom = useEditorStore((state) => state.zoom);
  const panX = useEditorStore((state) => state.panX);
  const panY = useEditorStore((state) => state.panY);
  const setViewport = useEditorStore((state) => state.setViewport);
  const { startDrag } = useDrag();

  const fitToViewport = useCallback(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const rect = container.getBoundingClientRect();
    const padding = 48;
    const fitScale = Math.min(
      (rect.width - padding * 2) / contentWidth,
      (rect.height - padding * 2) / contentHeight,
    );
    const nextZoom = clamp(fitScale || 1, 0.15, 6);
    const nextPanX = (rect.width - contentWidth * nextZoom) / 2;
    const nextPanY = (rect.height - contentHeight * nextZoom) / 2;

    setViewport(nextZoom, nextPanX, nextPanY);
  }, [containerRef, contentHeight, contentWidth, setViewport]);

  const handleWheel = useCallback(
    (event: WheelEvent<SVGSVGElement>) => {
      event.preventDefault();

      const rect = event.currentTarget.getBoundingClientRect();
      const cursorX = event.clientX - rect.left;
      const cursorY = event.clientY - rect.top;
      const scaleFactor = event.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = clamp(zoom * scaleFactor, 0.15, 8);
      const zoomRatio = nextZoom / zoom;
      const nextPanX = cursorX - (cursorX - panX) * zoomRatio;
      const nextPanY = cursorY - (cursorY - panY) * zoomRatio;

      setViewport(nextZoom, nextPanX, nextPanY);
    },
    [panX, panY, setViewport, zoom],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (event.button !== 1) {
        return;
      }

      const origin = {
        x: event.clientX,
        y: event.clientY,
        panX,
        panY,
      };

      startDrag(event, {
        onMove: (nativeEvent) => {
          const deltaX = nativeEvent.clientX - origin.x;
          const deltaY = nativeEvent.clientY - origin.y;
          setViewport(zoom, origin.panX + deltaX, origin.panY + deltaY);
        },
      });
    },
    [panX, panY, setViewport, startDrag, zoom],
  );

  return {
    handleWheel,
    handlePointerDown,
    fitToViewport,
  };
};

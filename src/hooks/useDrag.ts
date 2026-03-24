import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

type DragHandlers = {
  onMove: (event: PointerEvent) => void;
  onEnd?: (event: PointerEvent | null) => void;
  onStart?: () => void;
};

export const useDrag = () => {
  const frameRef = useRef<number | null>(null);
  const latestEventRef = useRef<PointerEvent | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const clearSession = useCallback((event: PointerEvent | null, handlers: DragHandlers) => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    latestEventRef.current = null;
    cleanupRef.current?.();
    cleanupRef.current = null;
    handlers.onEnd?.(event);
  }, []);

  useEffect(
    () => () => {
      cleanupRef.current?.();

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    },
    [],
  );

  const startDrag = useCallback(
    (event: React.PointerEvent<Element>, handlers: DragHandlers) => {
      event.preventDefault();
      event.stopPropagation();
      handlers.onStart?.();

      const flush = () => {
        if (latestEventRef.current) {
          handlers.onMove(latestEventRef.current);
        }

        frameRef.current = null;
      };

      const handlePointerMove = (nativeEvent: PointerEvent) => {
        latestEventRef.current = nativeEvent;

        if (frameRef.current === null) {
          frameRef.current = requestAnimationFrame(flush);
        }
      };

      const handlePointerUp = (nativeEvent: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerCancel);
        clearSession(nativeEvent, handlers);
      };

      const handlePointerCancel = (nativeEvent: PointerEvent) => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerCancel);
        clearSession(nativeEvent, handlers);
      };

      cleanupRef.current = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerCancel);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp, { once: false });
      window.addEventListener('pointercancel', handlePointerCancel, { once: false });
    },
    [clearSession],
  );

  return {
    startDrag,
  };
};

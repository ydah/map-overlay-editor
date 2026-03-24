import { useCallback } from 'react';
import type React from 'react';
import { useDrag } from './useDrag';

type ResizeHandlers = {
  onMove: (event: PointerEvent) => void;
  onEnd?: (event: PointerEvent | null) => void;
  onStart?: () => void;
};

export const useResize = () => {
  const { startDrag } = useDrag();

  const startResize = useCallback(
    (event: React.PointerEvent<Element>, handlers: ResizeHandlers) => {
      startDrag(event, handlers);
    },
    [startDrag],
  );

  return {
    startResize,
  };
};

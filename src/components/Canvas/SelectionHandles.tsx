import type React from 'react';
import type { Annotation } from '../../types/annotations';
import { getAnnotationBounds, getHandlePoints, type ResizeHandle } from '../../utils/geometry';

type SelectionHandlesProps = {
  annotation: Annotation;
  zoom: number;
  onHandlePointerDown: (event: React.PointerEvent<SVGRectElement>, handle: ResizeHandle) => void;
};

export const SelectionHandles = ({ annotation, zoom, onHandlePointerDown }: SelectionHandlesProps) => {
  const bounds = getAnnotationBounds(annotation);
  const handles = getHandlePoints(annotation);
  const handleSize = 10 / zoom;

  return (
    <g data-export-hidden="true">
      {annotation.type === 'arrow' ? (
        <line
          stroke="#0f766e"
          strokeDasharray={`${6 / zoom} ${4 / zoom}`}
          strokeWidth={2 / zoom}
          x1={annotation.x}
          x2={annotation.endX}
          y1={annotation.y}
          y2={annotation.endY}
        />
      ) : (
        <rect
          fill="none"
          height={bounds.height}
          stroke="#0f766e"
          strokeDasharray={`${6 / zoom} ${4 / zoom}`}
          strokeWidth={2 / zoom}
          width={bounds.width}
          x={bounds.x}
          y={bounds.y}
        />
      )}

      {handles.map((handle) => (
        <rect
          key={handle.key}
          fill="#ffffff"
          height={handleSize}
          onPointerDown={(event) => onHandlePointerDown(event, handle.key)}
          rx={2 / zoom}
          stroke="#0f766e"
          strokeWidth={2 / zoom}
          width={handleSize}
          x={handle.point.x - handleSize / 2}
          y={handle.point.y - handleSize / 2}
        />
      ))}
    </g>
  );
};

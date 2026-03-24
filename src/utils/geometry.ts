import type { Annotation, ArrowAnnotation, CircleAnnotation, RectangleAnnotation } from '../types/annotations';

export type Point = {
  x: number;
  y: number;
};

export type ResizeHandle =
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'nw'
  | 'start'
  | 'end';

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export const sortAnnotations = (annotations: Annotation[]) =>
  annotations.slice().sort((left, right) => left.zIndex - right.zIndex);

export const screenToCanvasPoint = (
  clientX: number,
  clientY: number,
  svg: SVGSVGElement,
  zoom: number,
  panX: number,
  panY: number,
): Point => {
  const rect = svg.getBoundingClientRect();

  return {
    x: (clientX - rect.left - panX) / zoom,
    y: (clientY - rect.top - panY) / zoom,
  };
};

export const moveAnnotation = (annotation: Annotation, delta: Point): Annotation => {
  switch (annotation.type) {
    case 'arrow':
      return {
        ...annotation,
        x: annotation.x + delta.x,
        y: annotation.y + delta.y,
        endX: annotation.endX + delta.x,
        endY: annotation.endY + delta.y,
      };
    default:
      return {
        ...annotation,
        x: annotation.x + delta.x,
        y: annotation.y + delta.y,
      };
  }
};

const resizeRectangle = (
  annotation: RectangleAnnotation,
  handle: Exclude<ResizeHandle, 'start' | 'end'>,
  delta: Point,
): RectangleAnnotation => {
  const minimumSize = 24;
  let nextX = annotation.x;
  let nextY = annotation.y;
  let nextWidth = annotation.width;
  let nextHeight = annotation.height;

  if (handle.includes('w')) {
    nextX = annotation.x + delta.x;
    nextWidth = annotation.width - delta.x;
  }

  if (handle.includes('e')) {
    nextWidth = annotation.width + delta.x;
  }

  if (handle.includes('n')) {
    nextY = annotation.y + delta.y;
    nextHeight = annotation.height - delta.y;
  }

  if (handle.includes('s')) {
    nextHeight = annotation.height + delta.y;
  }

  if (nextWidth < minimumSize) {
    if (handle.includes('w')) {
      nextX -= minimumSize - nextWidth;
    }

    nextWidth = minimumSize;
  }

  if (nextHeight < minimumSize) {
    if (handle.includes('n')) {
      nextY -= minimumSize - nextHeight;
    }

    nextHeight = minimumSize;
  }

  return {
    ...annotation,
    x: nextX,
    y: nextY,
    width: nextWidth,
    height: nextHeight,
  };
};

const resizeCircle = (
  annotation: CircleAnnotation,
  handle: Exclude<ResizeHandle, 'start' | 'end' | 'ne' | 'se' | 'sw' | 'nw'>,
  delta: Point,
): CircleAnnotation => {
  const minimumRadius = 16;
  let centerX = annotation.x;
  let centerY = annotation.y;
  let radiusX = annotation.radiusX;
  let radiusY = annotation.radiusY;

  if (handle === 'e' || handle === 'w') {
    centerX = annotation.x + delta.x / 2;
    radiusX = annotation.radiusX + (handle === 'e' ? delta.x : -delta.x) / 2;
  }

  if (handle === 'n' || handle === 's') {
    centerY = annotation.y + delta.y / 2;
    radiusY = annotation.radiusY + (handle === 's' ? delta.y : -delta.y) / 2;
  }

  radiusX = Math.max(radiusX, minimumRadius);
  radiusY = Math.max(radiusY, minimumRadius);

  return {
    ...annotation,
    x: centerX,
    y: centerY,
    radiusX,
    radiusY,
  };
};

const resizeArrow = (annotation: ArrowAnnotation, handle: ResizeHandle, delta: Point): ArrowAnnotation => {
  if (handle === 'start') {
    return {
      ...annotation,
      x: annotation.x + delta.x,
      y: annotation.y + delta.y,
    };
  }

  return {
    ...annotation,
    endX: annotation.endX + delta.x,
    endY: annotation.endY + delta.y,
  };
};

export const resizeAnnotation = (annotation: Annotation, handle: ResizeHandle, delta: Point): Annotation => {
  switch (annotation.type) {
    case 'rectangle':
      return resizeRectangle(annotation, handle as Exclude<ResizeHandle, 'start' | 'end'>, delta);
    case 'circle':
      return resizeCircle(
        annotation,
        handle as Exclude<ResizeHandle, 'start' | 'end' | 'ne' | 'se' | 'sw' | 'nw'>,
        delta,
      );
    case 'arrow':
      return resizeArrow(annotation, handle, delta);
    default:
      return annotation;
  }
};

export const getAnnotationBounds = (annotation: Annotation) => {
  switch (annotation.type) {
    case 'rectangle':
      return {
        x: annotation.x,
        y: annotation.y,
        width: annotation.width,
        height: annotation.height,
      };
    case 'circle':
      return {
        x: annotation.x - annotation.radiusX,
        y: annotation.y - annotation.radiusY,
        width: annotation.radiusX * 2,
        height: annotation.radiusY * 2,
      };
    case 'text': {
      const lines = annotation.content.split('\n');
      const width = Math.max(...lines.map((line) => line.length), 8) * annotation.fontSize * 0.62;
      const height = lines.length * (annotation.fontSize * 1.4);
      const x =
        annotation.textAlign === 'center'
          ? annotation.x - width / 2
          : annotation.textAlign === 'right'
            ? annotation.x - width
            : annotation.x;

      return {
        x,
        y: annotation.y - annotation.fontSize,
        width,
        height,
      };
    }
    case 'pin': {
      const width = Math.max(annotation.label.length * 11, 54);
      return {
        x: annotation.x - 16,
        y: annotation.y - 22,
        width: width + 30,
        height: 40,
      };
    }
    case 'arrow': {
      const x = Math.min(annotation.x, annotation.endX);
      const y = Math.min(annotation.y, annotation.endY);
      return {
        x,
        y,
        width: Math.abs(annotation.endX - annotation.x),
        height: Math.abs(annotation.endY - annotation.y),
      };
    }
    default: {
      const exhaustiveCheck: never = annotation;
      throw new Error(`Unsupported bounds calculation: ${String(exhaustiveCheck)}`);
    }
  }
};

export const getHandlePoints = (annotation: Annotation): Array<{ key: ResizeHandle; point: Point }> => {
  switch (annotation.type) {
    case 'rectangle':
      return [
        { key: 'nw', point: { x: annotation.x, y: annotation.y } },
        { key: 'n', point: { x: annotation.x + annotation.width / 2, y: annotation.y } },
        { key: 'ne', point: { x: annotation.x + annotation.width, y: annotation.y } },
        { key: 'e', point: { x: annotation.x + annotation.width, y: annotation.y + annotation.height / 2 } },
        { key: 'se', point: { x: annotation.x + annotation.width, y: annotation.y + annotation.height } },
        { key: 's', point: { x: annotation.x + annotation.width / 2, y: annotation.y + annotation.height } },
        { key: 'sw', point: { x: annotation.x, y: annotation.y + annotation.height } },
        { key: 'w', point: { x: annotation.x, y: annotation.y + annotation.height / 2 } },
      ];
    case 'circle':
      return [
        { key: 'n', point: { x: annotation.x, y: annotation.y - annotation.radiusY } },
        { key: 'e', point: { x: annotation.x + annotation.radiusX, y: annotation.y } },
        { key: 's', point: { x: annotation.x, y: annotation.y + annotation.radiusY } },
        { key: 'w', point: { x: annotation.x - annotation.radiusX, y: annotation.y } },
      ];
    case 'arrow':
      return [
        { key: 'start', point: { x: annotation.x, y: annotation.y } },
        { key: 'end', point: { x: annotation.endX, y: annotation.endY } },
      ];
    default:
      return [];
  }
};

export const reorderAnnotations = (annotations: Annotation[], sourceId: string, targetId: string): Annotation[] => {
  const ordered = sortAnnotations(annotations);
  const sourceIndex = ordered.findIndex((annotation) => annotation.id === sourceId);
  const targetIndex = ordered.findIndex((annotation) => annotation.id === targetId);

  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
    return annotations;
  }

  const [moved] = ordered.splice(sourceIndex, 1);
  ordered.splice(targetIndex, 0, moved);

  return ordered.map((annotation, index) => ({
    ...annotation,
    zIndex: index,
  }));
};

export const getArrowLabelPoint = (annotation: ArrowAnnotation): Point => ({
  x: (annotation.x + annotation.endX) / 2,
  y: (annotation.y + annotation.endY) / 2,
});

import { v4 as uuidv4 } from 'uuid';

export const ANNOTATION_TYPES = ['rectangle', 'circle', 'text', 'pin', 'arrow'] as const;
export const TOOL_TYPES = ['select', ...ANNOTATION_TYPES] as const;

export type AnnotationType = (typeof ANNOTATION_TYPES)[number];
export type EditorTool = (typeof TOOL_TYPES)[number];
export type LabelPosition = 'top' | 'bottom' | 'inside';
export type TextAlign = 'left' | 'center' | 'right';

export interface BaseAnnotation {
  id: string;
  type: AnnotationType;
  x: number;
  y: number;
  zIndex: number;
  locked: boolean;
  visible: boolean;
}

export interface RectangleAnnotation extends BaseAnnotation {
  type: 'rectangle';
  width: number;
  height: number;
  strokeColor: string;
  strokeWidth: number;
  strokeDasharray: string;
  fillColor: string;
  fillOpacity: number;
  borderRadius: number;
  label: string;
  labelPosition: LabelPosition;
  sublabel: string;
  fontSize: number;
}

export interface CircleAnnotation extends BaseAnnotation {
  type: 'circle';
  radiusX: number;
  radiusY: number;
  strokeColor: string;
  strokeWidth: number;
  strokeDasharray: string;
  fillColor: string;
  fillOpacity: number;
  label: string;
  fontSize: number;
}

export interface TextAnnotation extends BaseAnnotation {
  type: 'text';
  content: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  backgroundColor: string;
  textStroke: boolean;
  textStrokeWidth: number;
  textAlign: TextAlign;
}

export interface PinAnnotation extends BaseAnnotation {
  type: 'pin';
  icon: string;
  label: string;
  color: string;
  badgeStyle: boolean;
}

export interface ArrowAnnotation extends BaseAnnotation {
  type: 'arrow';
  endX: number;
  endY: number;
  strokeColor: string;
  strokeWidth: number;
  arrowHead: boolean;
  label: string;
}

export type Annotation =
  | RectangleAnnotation
  | CircleAnnotation
  | TextAnnotation
  | PinAnnotation
  | ArrowAnnotation;

export interface Project {
  version: 1;
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  annotations: Annotation[];
}

export type AnnotationPreset<T extends AnnotationType = AnnotationType> = {
  name: string;
  type: T;
  props: Partial<Extract<Annotation, { type: T }>>;
};

export const DEFAULT_CANVAS_SIZE = {
  width: 1280,
  height: 720,
} as const;

export const DEFAULT_PROJECT: Project = {
  version: 1,
  canvasWidth: DEFAULT_CANVAS_SIZE.width,
  canvasHeight: DEFAULT_CANVAS_SIZE.height,
  backgroundColor: '#ffffff',
  annotations: [],
};

type BaseFactoryInput = {
  x: number;
  y: number;
  zIndex?: number;
};

const createBaseAnnotation = <T extends AnnotationType>({
  x,
  y,
  zIndex = 0,
  type,
}: BaseFactoryInput & { type: T }): BaseAnnotation & { type: T } => ({
  id: uuidv4(),
  type,
  x,
  y,
  zIndex,
  locked: false,
  visible: true,
});

export const createRectangleAnnotation = (
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<RectangleAnnotation> = {},
): RectangleAnnotation => ({
  ...createBaseAnnotation({ type: 'rectangle', x, y, zIndex }),
  width: 220,
  height: 120,
  strokeColor: '#3b82f6',
  strokeWidth: 3,
  strokeDasharray: '8 4',
  fillColor: '#3b82f6',
  fillOpacity: 0.15,
  borderRadius: 12,
  label: 'エリア名',
  labelPosition: 'top',
  sublabel: '説明テキスト',
  fontSize: 16,
  ...overrides,
});

export const createCircleAnnotation = (
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<CircleAnnotation> = {},
): CircleAnnotation => ({
  ...createBaseAnnotation({ type: 'circle', x, y, zIndex }),
  radiusX: 90,
  radiusY: 60,
  strokeColor: '#a855f7',
  strokeWidth: 2,
  strokeDasharray: '6 3',
  fillColor: '#a855f7',
  fillOpacity: 0.1,
  label: 'スポット名',
  fontSize: 14,
  ...overrides,
});

export const createTextAnnotation = (
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<TextAnnotation> = {},
): TextAnnotation => ({
  ...createBaseAnnotation({ type: 'text', x, y, zIndex }),
  content: 'コメント',
  fontSize: 18,
  fontWeight: 700,
  color: '#1e293b',
  backgroundColor: '',
  textStroke: false,
  textStrokeWidth: 2,
  textAlign: 'left',
  ...overrides,
});

export const createPinAnnotation = (
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<PinAnnotation> = {},
): PinAnnotation => ({
  ...createBaseAnnotation({ type: 'pin', x, y, zIndex }),
  icon: '📍',
  label: 'ポイント名',
  color: '#ef4444',
  badgeStyle: true,
  ...overrides,
});

export const createArrowAnnotation = (
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<ArrowAnnotation> = {},
): ArrowAnnotation => ({
  ...createBaseAnnotation({ type: 'arrow', x, y, zIndex }),
  endX: x + 140,
  endY: y + 80,
  strokeColor: '#64748b',
  strokeWidth: 3,
  arrowHead: true,
  label: 'ルート',
  ...overrides,
});

export const createAnnotation = <T extends AnnotationType>(
  type: T,
  x: number,
  y: number,
  zIndex = 0,
  overrides: Partial<Extract<Annotation, { type: T }>> = {},
): Extract<Annotation, { type: T }> => {
  switch (type) {
    case 'rectangle':
      return createRectangleAnnotation(x, y, zIndex, overrides as Partial<RectangleAnnotation>) as Extract<
        Annotation,
        { type: T }
      >;
    case 'circle':
      return createCircleAnnotation(x, y, zIndex, overrides as Partial<CircleAnnotation>) as Extract<
        Annotation,
        { type: T }
      >;
    case 'text':
      return createTextAnnotation(x, y, zIndex, overrides as Partial<TextAnnotation>) as Extract<
        Annotation,
        { type: T }
      >;
    case 'pin':
      return createPinAnnotation(x, y, zIndex, overrides as Partial<PinAnnotation>) as Extract<
        Annotation,
        { type: T }
      >;
    case 'arrow':
      return createArrowAnnotation(x, y, zIndex, overrides as Partial<ArrowAnnotation>) as Extract<
        Annotation,
        { type: T }
      >;
    default: {
      const exhaustiveCheck: never = type;
      throw new Error(`Unsupported annotation type: ${String(exhaustiveCheck)}`);
    }
  }
};

export const duplicateAnnotation = (annotation: Annotation, zIndex: number): Annotation => {
  const offset = 28;

  switch (annotation.type) {
    case 'rectangle':
      return {
        ...annotation,
        id: uuidv4(),
        x: annotation.x + offset,
        y: annotation.y + offset,
        zIndex,
      };
    case 'circle':
      return {
        ...annotation,
        id: uuidv4(),
        x: annotation.x + offset,
        y: annotation.y + offset,
        zIndex,
      };
    case 'text':
      return {
        ...annotation,
        id: uuidv4(),
        x: annotation.x + offset,
        y: annotation.y + offset,
        zIndex,
      };
    case 'pin':
      return {
        ...annotation,
        id: uuidv4(),
        x: annotation.x + offset,
        y: annotation.y + offset,
        zIndex,
      };
    case 'arrow':
      return {
        ...annotation,
        id: uuidv4(),
        x: annotation.x + offset,
        y: annotation.y + offset,
        endX: annotation.endX + offset,
        endY: annotation.endY + offset,
        zIndex,
      };
    default: {
      const exhaustiveCheck: never = annotation;
      throw new Error(`Unsupported annotation duplication: ${String(exhaustiveCheck)}`);
    }
  }
};

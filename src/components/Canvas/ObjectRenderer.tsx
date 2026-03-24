import { memo } from 'react';
import type React from 'react';
import type { Annotation, ArrowAnnotation, CircleAnnotation, RectangleAnnotation, TextAnnotation } from '../../types/annotations';
import { getAnnotationBounds, getArrowLabelPoint } from '../../utils/geometry';

type ObjectRendererProps = {
  annotation: Annotation;
  markerPrefix: string;
  onPointerDown: (event: React.PointerEvent<SVGGElement>, annotation: Annotation) => void;
};

const renderTextLines = (
  lines: string[],
  fontSize: number,
  x: number,
  y: number,
  anchor: 'start' | 'middle' | 'end',
) => (
  <text
    fill="currentColor"
    fontSize={fontSize}
    textAnchor={anchor}
    x={x}
    y={y}
  >
    {lines.map((line, index) => (
      <tspan
        dy={index === 0 ? 0 : fontSize * 1.28}
        key={`${line}-${index}`}
        x={x}
      >
        {line}
      </tspan>
    ))}
  </text>
);

const RectangleShape = ({ annotation }: { annotation: RectangleAnnotation }) => {
  const labelY =
    annotation.labelPosition === 'top'
      ? annotation.y - 10
      : annotation.labelPosition === 'inside'
        ? annotation.y + annotation.height / 2 - annotation.fontSize * 0.3
        : annotation.y + annotation.height + annotation.fontSize + 6;
  const labelAnchor = annotation.labelPosition === 'inside' ? 'middle' : 'start';
  const labelX = annotation.labelPosition === 'inside' ? annotation.x + annotation.width / 2 : annotation.x;

  return (
    <>
      <rect
        fill={annotation.fillColor}
        fillOpacity={annotation.fillOpacity}
        height={annotation.height}
        rx={annotation.borderRadius}
        stroke={annotation.strokeColor}
        strokeDasharray={annotation.strokeDasharray}
        strokeWidth={annotation.strokeWidth}
        width={annotation.width}
        x={annotation.x}
        y={annotation.y}
      />
      {annotation.label ? (
        <text
          fill={annotation.strokeColor}
          fontSize={annotation.fontSize}
          fontWeight={700}
          textAnchor={labelAnchor}
          x={labelX}
          y={labelY}
        >
          {annotation.label}
        </text>
      ) : null}
      {annotation.sublabel ? (
        <text
          fill={annotation.strokeColor}
          fillOpacity={0.86}
          fontSize={Math.max(annotation.fontSize - 3, 9)}
          textAnchor={labelAnchor}
          x={labelX}
          y={labelY + Math.max(annotation.fontSize - 2, 11)}
        >
          {annotation.sublabel}
        </text>
      ) : null}
    </>
  );
};

const CircleShape = ({ annotation }: { annotation: CircleAnnotation }) => {
  const lines = annotation.label.split('\n');

  return (
    <>
      <ellipse
        cx={annotation.x}
        cy={annotation.y}
        fill={annotation.fillColor}
        fillOpacity={annotation.fillOpacity}
        rx={annotation.radiusX}
        ry={annotation.radiusY}
        stroke={annotation.strokeColor}
        strokeDasharray={annotation.strokeDasharray}
        strokeWidth={annotation.strokeWidth}
      />
      <g
        fill={annotation.strokeColor}
        style={{ color: annotation.strokeColor }}
      >
        {renderTextLines(
          lines,
          annotation.fontSize,
          annotation.x,
          annotation.y - ((lines.length - 1) * annotation.fontSize * 1.28) / 2,
          'middle',
        )}
      </g>
    </>
  );
};

const TextShape = ({ annotation }: { annotation: TextAnnotation }) => {
  const lines = annotation.content.split('\n');
  const bounds = getAnnotationBounds(annotation);
  const anchor = annotation.textAlign === 'center' ? 'middle' : annotation.textAlign === 'right' ? 'end' : 'start';
  const lineStartY = annotation.y;

  return (
    <>
      {annotation.backgroundColor ? (
        <rect
          fill={annotation.backgroundColor}
          fillOpacity={0.85}
          height={bounds.height + annotation.fontSize * 0.4}
          rx={12}
          width={bounds.width + annotation.fontSize * 0.7}
          x={bounds.x - annotation.fontSize * 0.35}
          y={bounds.y - annotation.fontSize * 0.1}
        />
      ) : null}
      <text
        fill={annotation.color}
        fontSize={annotation.fontSize}
        fontWeight={annotation.fontWeight}
        paintOrder={annotation.textStroke ? 'stroke fill' : undefined}
        stroke={annotation.textStroke ? '#ffffff' : 'transparent'}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={annotation.textStroke ? annotation.textStrokeWidth : 0}
        textAnchor={anchor}
        x={annotation.x}
        y={lineStartY}
      >
        {lines.map((line, index) => (
          <tspan
            dy={index === 0 ? 0 : annotation.fontSize * 1.35}
            key={`${line}-${index}`}
            x={annotation.x}
          >
            {line}
          </tspan>
        ))}
      </text>
    </>
  );
};

const PinShape = ({ annotation }: { annotation: Annotation & { type: 'pin' } }) => {
  const labelWidth = Math.max(annotation.label.length * 12, 58);

  return (
    <g transform={`translate(${annotation.x} ${annotation.y})`}>
      <text
        dominantBaseline="middle"
        fill={annotation.color}
        fontSize={26}
        textAnchor="middle"
        x={0}
        y={0}
      >
        {annotation.icon}
      </text>
      {annotation.badgeStyle ? (
        <>
          <rect
            fill={annotation.color}
            height={28}
            rx={14}
            width={labelWidth}
            x={18}
            y={-14}
          />
          <text
            dominantBaseline="middle"
            fill="#ffffff"
            fontSize={13}
            fontWeight={700}
            textAnchor="middle"
            x={18 + labelWidth / 2}
            y={0}
          >
            {annotation.label}
          </text>
        </>
      ) : (
        <text
          fill={annotation.color}
          fontSize={14}
          fontWeight={600}
          x={20}
          y={5}
        >
          {annotation.label}
        </text>
      )}
    </g>
  );
};

const ArrowShape = ({
  annotation,
  markerPrefix,
}: {
  annotation: ArrowAnnotation;
  markerPrefix: string;
}) => {
  const markerId = `${markerPrefix}-arrow-head-${annotation.id}`;
  const labelPoint = getArrowLabelPoint(annotation);

  return (
    <>
      <defs>
        <marker
          id={markerId}
          markerHeight="8"
          markerWidth="8"
          orient="auto"
          refX="7"
          refY="4"
        >
          <path
            d="M0 0L8 4L0 8Z"
            fill={annotation.strokeColor}
          />
        </marker>
      </defs>
      <line
        markerEnd={annotation.arrowHead ? `url(#${markerId})` : undefined}
        stroke={annotation.strokeColor}
        strokeWidth={annotation.strokeWidth}
        x1={annotation.x}
        x2={annotation.endX}
        y1={annotation.y}
        y2={annotation.endY}
      />
      {annotation.label ? (
        <g transform={`translate(${labelPoint.x} ${labelPoint.y})`}>
          <rect
            fill="rgba(255,255,255,0.78)"
            height={22}
            rx={11}
            width={Math.max(annotation.label.length * 10, 42)}
            x={-Math.max(annotation.label.length * 10, 42) / 2}
            y={-18}
          />
          <text
            fill={annotation.strokeColor}
            fontSize={12}
            fontWeight={700}
            textAnchor="middle"
            y={-3}
          >
            {annotation.label}
          </text>
        </g>
      ) : null}
    </>
  );
};

const ObjectRendererComponent = ({ annotation, markerPrefix, onPointerDown }: ObjectRendererProps) => {
  if (!annotation.visible) {
    return null;
  }

  return (
    <g
      aria-label={`${annotation.type} annotation`}
      onPointerDown={(event) => onPointerDown(event, annotation)}
      style={{ cursor: annotation.locked ? 'default' : 'move' }}
    >
      {annotation.type === 'rectangle' ? <RectangleShape annotation={annotation} /> : null}
      {annotation.type === 'circle' ? <CircleShape annotation={annotation} /> : null}
      {annotation.type === 'text' ? <TextShape annotation={annotation} /> : null}
      {annotation.type === 'pin' ? <PinShape annotation={annotation} /> : null}
      {annotation.type === 'arrow' ? (
        <ArrowShape
          annotation={annotation}
          markerPrefix={markerPrefix}
        />
      ) : null}
    </g>
  );
};

export const ObjectRenderer = memo(ObjectRendererComponent);

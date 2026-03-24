import { toPng } from 'html-to-image';

type ExportPngOptions = {
  node: HTMLElement;
  pixelRatio: 1 | 2;
  backgroundColor: string;
};

const buildTimestamp = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');

  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
};

export const renderNodeToPng = async ({ node, pixelRatio, backgroundColor }: ExportPngOptions) =>
  toPng(node, {
    cacheBust: true,
    pixelRatio,
    backgroundColor,
  });

export const exportPng = async ({ node, pixelRatio, backgroundColor }: ExportPngOptions) => {
  const dataUrl = await renderNodeToPng({
    node,
    pixelRatio,
    backgroundColor,
  });

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `mapoverlay-${buildTimestamp()}.png`;
  link.click();

  return dataUrl;
};

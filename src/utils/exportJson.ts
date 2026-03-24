import type { Project } from '../types/annotations';

const PROJECT_VERSION = 1;

const triggerDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export const exportProjectJson = (project: Project) => {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  triggerDownload(blob, `mapoverlay-${timestamp}.json`);
};

const hasValidVersion = (candidate: unknown): candidate is { version: number } =>
  typeof candidate === 'object' && candidate !== null && 'version' in candidate && typeof candidate.version === 'number';

export const parseImportedProject = async (file: File): Promise<Project> => {
  const text = await file.text();
  const parsed: unknown = JSON.parse(text);

  if (!hasValidVersion(parsed) || parsed.version !== PROJECT_VERSION) {
    throw new Error('未対応のプロジェクト形式です。');
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('annotations' in parsed) ||
    !Array.isArray(parsed.annotations) ||
    !('canvasWidth' in parsed) ||
    !('canvasHeight' in parsed)
  ) {
    throw new Error('プロジェクトデータが不正です。');
  }

  return parsed as Project;
};

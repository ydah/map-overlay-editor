import type { Project } from '../types/annotations';

export const LOCAL_STORAGE_KEY = 'map-overlay-editor/workspace';

export type WorkspaceSnapshot = {
  project: Project;
  backgroundImage: string | null;
};

export const saveWorkspaceSnapshot = (snapshot: WorkspaceSnapshot) => {
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
};

export const loadWorkspaceSnapshot = (): WorkspaceSnapshot | null => {
  const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as WorkspaceSnapshot;
  } catch {
    return null;
  }
};

export const clearWorkspaceSnapshot = () => {
  window.localStorage.removeItem(LOCAL_STORAGE_KEY);
};

import type { Annotation, Project } from '../types/annotations';

export const cloneProject = (project: Project): Project => structuredClone(project);

export const createHistoryState = (project: Project) => {
  const snapshot = cloneProject(project);

  return {
    history: [snapshot],
    historyIndex: 0,
  };
};

export const normalizeZIndexes = (annotations: Annotation[]): Annotation[] =>
  annotations
    .slice()
    .sort((left, right) => left.zIndex - right.zIndex)
    .map((annotation, index) => ({
      ...annotation,
      zIndex: index,
    }));

export const withNormalizedZIndexes = (project: Project): Project => ({
  ...project,
  annotations: normalizeZIndexes(project.annotations),
});

export const pushProjectHistory = (
  history: Project[],
  historyIndex: number,
  project: Project,
) => {
  const snapshot = cloneProject(withNormalizedZIndexes(project));
  const nextHistory = history.slice(0, historyIndex + 1);
  const currentEntry = nextHistory.at(-1);

  if (currentEntry && JSON.stringify(currentEntry) === JSON.stringify(snapshot)) {
    return {
      history: nextHistory,
      historyIndex: nextHistory.length - 1,
      snapshot,
    };
  }

  nextHistory.push(snapshot);

  if (nextHistory.length > 120) {
    nextHistory.shift();
  }

  return {
    history: nextHistory,
    historyIndex: nextHistory.length - 1,
    snapshot,
  };
};

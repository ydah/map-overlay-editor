import { create } from 'zustand';
import type { Annotation, AnnotationPreset, EditorTool, Project } from '../types/annotations';
import { DEFAULT_PROJECT, duplicateAnnotation } from '../types/annotations';
import { createHistoryState, pushProjectHistory, withNormalizedZIndexes } from './historyMiddleware';
import { reorderAnnotations } from '../utils/geometry';

type PatchForAnnotation = Partial<Annotation>;
type UpdateOptions = {
  recordHistory?: boolean;
};

type WorkspaceSnapshot = {
  project: Project;
  backgroundImage: string | null;
};

export interface EditorState {
  project: Project;
  backgroundImage: string | null;
  selectedIds: string[];
  activeTool: EditorTool;
  zoom: number;
  panX: number;
  panY: number;
  history: Project[];
  historyIndex: number;
  pendingPlacementPreset: AnnotationPreset | null;
  isHydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
  addAnnotation: (annotation: Annotation) => void;
  updateAnnotation: (id: string, patch: PatchForAnnotation, options?: UpdateOptions) => void;
  replaceAnnotation: (id: string, nextAnnotation: Annotation, options?: UpdateOptions) => void;
  deleteAnnotation: (id: string) => void;
  duplicateAnnotation: (id: string) => void;
  moveLayer: (id: string, direction: 'up' | 'down') => void;
  moveLayerToEdge: (id: string, direction: 'front' | 'back') => void;
  reorderLayer: (sourceId: string, targetId: string) => void;
  toggleAnnotationVisibility: (id: string) => void;
  toggleAnnotationLock: (id: string) => void;
  setBackgroundImage: (dataUrl: string | null, dimensions?: { width: number; height: number }) => void;
  setBackgroundColor: (color: string) => void;
  setSelectedIds: (ids: string[]) => void;
  clearSelection: () => void;
  setActiveTool: (tool: EditorTool) => void;
  setViewport: (zoom: number, panX: number, panY: number) => void;
  setPendingPlacementPreset: (preset: AnnotationPreset | null) => void;
  applyPresetToAnnotation: (id: string, preset: AnnotationPreset) => void;
  commitHistory: () => void;
  undo: () => void;
  redo: () => void;
  exportProject: () => Project;
  importProject: (project: Project) => void;
  loadWorkspace: (snapshot: WorkspaceSnapshot) => void;
  createNewProject: () => void;
}

const initialProject = structuredClone(DEFAULT_PROJECT);
const initialHistory = createHistoryState(initialProject);

export const useEditorStore = create<EditorState>((set, get) => {
  const updateProject = (updater: (project: Project) => Project, options: UpdateOptions = {}) => {
    if (options.recordHistory === false) {
      set((state) => ({
        project: withNormalizedZIndexes(updater(state.project)),
      }));
      return;
    }

    set((state) => {
      const nextProject = withNormalizedZIndexes(updater(state.project));
      const { history, historyIndex } = pushProjectHistory(state.history, state.historyIndex, nextProject);

      return {
        project: nextProject,
        history,
        historyIndex,
      };
    });
  };

  return {
  project: initialProject,
  backgroundImage: null,
  selectedIds: [],
  activeTool: 'select',
  zoom: 1,
  panX: 0,
  panY: 0,
  history: initialHistory.history,
  historyIndex: initialHistory.historyIndex,
  pendingPlacementPreset: null,
  isHydrated: false,
  setHydrated: (hydrated) => set({ isHydrated: hydrated }),
  addAnnotation: (annotation) => {
    updateProject((project) => ({
      ...project,
      annotations: [...project.annotations, annotation],
    }));
    set({
      selectedIds: [annotation.id],
      pendingPlacementPreset: null,
    });
  },
  updateAnnotation: (id, patch, options) => {
    updateProject(
      (project) => ({
        ...project,
        annotations: project.annotations.map((annotation) =>
          annotation.id === id ? ({ ...annotation, ...patch } as Annotation) : annotation,
        ),
      }),
      options,
    );
  },
  replaceAnnotation: (id, nextAnnotation, options) => {
    updateProject(
      (project) => ({
        ...project,
        annotations: project.annotations.map((annotation) => (annotation.id === id ? nextAnnotation : annotation)),
      }),
      options,
    );
  },
  deleteAnnotation: (id) => {
    updateProject((project) => ({
      ...project,
      annotations: project.annotations.filter((annotation) => annotation.id !== id),
    }));
    set((state) => ({
      selectedIds: state.selectedIds.filter((selectedId) => selectedId !== id),
    }));
  },
  duplicateAnnotation: (id) => {
    const annotation = get().project.annotations.find((item) => item.id === id);

    if (!annotation) {
      return;
    }

    const nextZIndex = get().project.annotations.length;
    const clone = duplicateAnnotation(annotation, nextZIndex);

    updateProject((project) => ({
      ...project,
      annotations: [...project.annotations, clone],
    }));

    set({
      selectedIds: [clone.id],
      activeTool: 'select',
    });
  },
  moveLayer: (id, direction) => {
    updateProject((project) => {
      const ordered = project.annotations.slice().sort((left, right) => left.zIndex - right.zIndex);
      const index = ordered.findIndex((annotation) => annotation.id === id);

      if (index < 0) {
        return project;
      }

      const targetIndex = direction === 'up' ? index + 1 : index - 1;

      if (targetIndex < 0 || targetIndex >= ordered.length) {
        return project;
      }

      const [moved] = ordered.splice(index, 1);
      ordered.splice(targetIndex, 0, moved);

      return {
        ...project,
        annotations: ordered.map((annotation, orderIndex) => ({
          ...annotation,
          zIndex: orderIndex,
        })),
      };
    });
  },
  moveLayerToEdge: (id, direction) => {
    updateProject((project) => {
      const ordered = project.annotations.slice().sort((left, right) => left.zIndex - right.zIndex);
      const index = ordered.findIndex((annotation) => annotation.id === id);

      if (index < 0) {
        return project;
      }

      const [moved] = ordered.splice(index, 1);

      if (direction === 'front') {
        ordered.push(moved);
      } else {
        ordered.unshift(moved);
      }

      return {
        ...project,
        annotations: ordered.map((annotation, orderIndex) => ({
          ...annotation,
          zIndex: orderIndex,
        })),
      };
    });
  },
  reorderLayer: (sourceId, targetId) => {
    updateProject((project) => ({
      ...project,
      annotations: reorderAnnotations(project.annotations, sourceId, targetId),
    }));
  },
  toggleAnnotationVisibility: (id) => {
    updateProject((project) => ({
      ...project,
      annotations: project.annotations.map((annotation) =>
        annotation.id === id ? { ...annotation, visible: !annotation.visible } : annotation,
      ),
    }));
  },
  toggleAnnotationLock: (id) => {
    updateProject((project) => ({
      ...project,
      annotations: project.annotations.map((annotation) =>
        annotation.id === id ? { ...annotation, locked: !annotation.locked } : annotation,
      ),
    }));
  },
  setBackgroundImage: (dataUrl, dimensions) => {
    set((state) => ({
      backgroundImage: dataUrl,
      project:
        dataUrl && dimensions
          ? {
              ...state.project,
              canvasWidth: dimensions.width,
              canvasHeight: dimensions.height,
            }
          : state.project,
    }));
  },
  setBackgroundColor: (color) =>
    updateProject((project) => ({
      ...project,
      backgroundColor: color,
    })),
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  clearSelection: () => set({ selectedIds: [] }),
  setActiveTool: (tool) => set({ activeTool: tool }),
  setViewport: (zoom, panX, panY) => set({ zoom, panX, panY }),
  setPendingPlacementPreset: (preset) => set({ pendingPlacementPreset: preset }),
  applyPresetToAnnotation: (id, preset) => {
    const target = get().project.annotations.find((annotation) => annotation.id === id);

    if (!target || target.type !== preset.type) {
      return;
    }

    get().updateAnnotation(id, preset.props as PatchForAnnotation);
  },
  commitHistory: () => {
    const state = get();
    const normalized = withNormalizedZIndexes(state.project);
    const { history, historyIndex } = pushProjectHistory(state.history, state.historyIndex, normalized);

    set({
      project: normalized,
      history,
      historyIndex,
    });
  },
  undo: () => {
    const state = get();

    if (state.historyIndex <= 0) {
      return;
    }

    const historyIndex = state.historyIndex - 1;
    const snapshot = structuredClone(state.history[historyIndex]);

    set({
      project: snapshot,
      historyIndex,
      selectedIds: [],
      activeTool: 'select',
      pendingPlacementPreset: null,
    });
  },
  redo: () => {
    const state = get();

    if (state.historyIndex >= state.history.length - 1) {
      return;
    }

    const historyIndex = state.historyIndex + 1;
    const snapshot = structuredClone(state.history[historyIndex]);

    set({
      project: snapshot,
      historyIndex,
      selectedIds: [],
      activeTool: 'select',
      pendingPlacementPreset: null,
    });
  },
  exportProject: () => structuredClone(get().project),
  importProject: (project) => {
    const normalized = withNormalizedZIndexes(project);
    const { history, historyIndex } = createHistoryState(normalized);

    set({
      project: normalized,
      backgroundImage: null,
      history,
      historyIndex,
      selectedIds: [],
      activeTool: 'select',
      pendingPlacementPreset: null,
      zoom: 1,
      panX: 0,
      panY: 0,
    });
  },
  loadWorkspace: ({ project, backgroundImage }) => {
    const normalized = withNormalizedZIndexes(project);
    const { history, historyIndex } = createHistoryState(normalized);

    set({
      project: normalized,
      backgroundImage,
      history,
      historyIndex,
      selectedIds: [],
      activeTool: 'select',
      pendingPlacementPreset: null,
      zoom: 1,
      panX: 0,
      panY: 0,
      isHydrated: true,
    });
  },
  createNewProject: () => {
    const freshProject = structuredClone(DEFAULT_PROJECT);
    const { history, historyIndex } = createHistoryState(freshProject);

    set({
      project: freshProject,
      backgroundImage: null,
      selectedIds: [],
      activeTool: 'select',
      zoom: 1,
      panX: 0,
      panY: 0,
      history,
      historyIndex,
      pendingPlacementPreset: null,
      isHydrated: true,
    });
  },
  };
});

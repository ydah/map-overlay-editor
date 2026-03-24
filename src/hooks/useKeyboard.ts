import { useEffect } from 'react';
import { useEditorStore } from '../store/useEditorStore';

const isEditableElement = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
};

export const useKeyboard = () => {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const deleteAnnotation = useEditorStore((state) => state.deleteAnnotation);
  const duplicateAnnotation = useEditorStore((state) => state.duplicateAnnotation);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const clearSelection = useEditorStore((state) => state.clearSelection);
  const setActiveTool = useEditorStore((state) => state.setActiveTool);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) {
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        const [selectedId] = selectedIds;

        if (selectedId) {
          event.preventDefault();
          deleteAnnotation(selectedId);
        }

        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
        const [selectedId] = selectedIds;

        if (selectedId) {
          event.preventDefault();
          duplicateAnnotation(selectedId);
        }

        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();

        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }

        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        clearSelection();
        setActiveTool('select');
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [clearSelection, deleteAnnotation, duplicateAnnotation, redo, selectedIds, setActiveTool, undo]);
};

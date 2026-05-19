import { create } from 'zustand';

interface Section {
  id: string;
  type: string;
  content: Record<string, unknown>;
  styles: Record<string, unknown>;
}

interface EditorState {
  sections: Section[];
  selectedSectionId: string | null;
  undoStack: Section[][];
  redoStack: Section[][];
  isDirty: boolean;
  breakpoint: 'desktop' | 'tablet' | 'mobile';
  setSections: (sections: Section[]) => void;
  addSection: (section: Section) => void;
  updateSection: (id: string, data: Partial<Section>) => void;
  removeSection: (id: string) => void;
  moveSection: (fromIndex: number, toIndex: number) => void;
  selectSection: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
  setBreakpoint: (bp: 'desktop' | 'tablet' | 'mobile') => void;
  saveState: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  sections: [],
  selectedSectionId: null,
  undoStack: [],
  redoStack: [],
  isDirty: false,
  breakpoint: 'desktop',

  setSections: (sections) => set({ sections, isDirty: false }),

  addSection: (section) => {
    const state = get();
    state.saveState();
    set({
      sections: [...state.sections, section],
      isDirty: true,
    });
  },

  updateSection: (id, data) => {
    const state = get();
    state.saveState();
    set({
      sections: state.sections.map((s) =>
        s.id === id ? { ...s, ...data } : s,
      ),
      isDirty: true,
    });
  },

  removeSection: (id) => {
    const state = get();
    state.saveState();
    set({
      sections: state.sections.filter((s) => s.id !== id),
      selectedSectionId:
        state.selectedSectionId === id ? null : state.selectedSectionId,
      isDirty: true,
    });
  },

  moveSection: (fromIndex, toIndex) => {
    const state = get();
    state.saveState();
    const sections = [...state.sections];
    const [moved] = sections.splice(fromIndex, 1);
    sections.splice(toIndex, 0, moved);
    set({ sections, isDirty: true });
  },

  selectSection: (id) => set({ selectedSectionId: id }),

  undo: () => {
    const { undoStack, sections } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    set({
      sections: prev,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...get().redoStack, sections],
      isDirty: true,
    });
  },

  redo: () => {
    const { redoStack, sections } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    set({
      sections: next,
      redoStack: redoStack.slice(0, -1),
      undoStack: [...get().undoStack, sections],
      isDirty: true,
    });
  },

  setBreakpoint: (breakpoint) => set({ breakpoint }),

  saveState: () => {
    const { sections, undoStack } = get();
    set({
      undoStack: [...undoStack.slice(-49), sections],
      redoStack: [],
    });
  },
}));

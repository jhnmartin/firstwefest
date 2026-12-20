import { useCallback, useReducer } from "react";
import type { KitElement } from "./model";

// Everything undo and redo cover: the focused asset's design.
export type Doc = { elements: KitElement[]; background: string };

type State = {
  past: Doc[];
  present: Doc;
  future: Doc[];
  // The key and time of the last change, to fold a run of related changes
  // (a drag, typing in one field) into a single undo step.
  key: string | null;
  time: number;
};

type Action =
  | { type: "apply"; update: (doc: Doc) => Doc; key?: string; time: number }
  | { type: "undo" }
  | { type: "redo" };

const LIMIT = 200;
const FOLD_MS = 1000;
// A pointer gesture is one step however long it takes.
export const GESTURE = "gesture:";

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "apply": {
      const present = action.update(state.present);
      if (present === state.present) return state;
      const folds =
        action.key !== undefined &&
        action.key === state.key &&
        (action.key.startsWith(GESTURE) || action.time - state.time < FOLD_MS);
      return {
        past: folds
          ? state.past
          : [...state.past, state.present].slice(-LIMIT),
        present,
        future: [],
        key: action.key ?? null,
        time: action.time,
      };
    }
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
        key: null,
        time: 0,
      };
    }
    case "redo": {
      const [next, ...future] = state.future;
      if (!next) return state;
      return {
        past: [...state.past, state.present],
        present: next,
        future,
        key: null,
        time: 0,
      };
    }
  }
}

export type Apply = (update: (doc: Doc) => Doc, key?: string) => void;

export function useHistory(initial: Doc) {
  const [state, dispatch] = useReducer(reducer, {
    past: [],
    present: initial,
    future: [],
    key: null,
    time: 0,
  });

  // Changes sharing a key fold into one undo step while they keep coming.
  const apply: Apply = useCallback(
    (update, key) =>
      dispatch({ type: "apply", update, key, time: Date.now() }),
    [],
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  return {
    doc: state.present,
    apply,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

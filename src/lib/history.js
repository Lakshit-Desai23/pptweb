import { useCallback, useReducer } from 'react';

// Undo / redo history
function reducer(state, a) {
  if (a.type === 'reset') return { past: [], present: a.value, future: [] };
  if (a.type === 'set') {
    if (a.commit) {
      if (JSON.stringify(state.present) === JSON.stringify(a.value)) return state;
      return { past: [...state.past, state.present].slice(-80), present: a.value, future: [] };
    }
    return { ...state, present: a.value };
  }
  if (a.type === 'undo' && state.past.length) {
    return { past: state.past.slice(0, -1), present: state.past[state.past.length - 1], future: [state.present, ...state.future] };
  }
  if (a.type === 'redo' && state.future.length) {
    return { past: [...state.past, state.present], present: state.future[0], future: state.future.slice(1) };
  }
  return state;
}

export function useHistory(initial) {
  const [state, dispatch] = useReducer(reducer, { past: [], present: initial, future: [] });
  return {
    value: state.present,
    set: useCallback((value, commit = true) => dispatch({ type: 'set', value, commit }), []),
    reset: useCallback((value) => dispatch({ type: 'reset', value }), []),
    undo: useCallback(() => dispatch({ type: 'undo' }), []),
    redo: useCallback(() => dispatch({ type: 'redo' }), []),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}

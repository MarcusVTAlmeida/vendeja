/**
 * Histórico de desfazer/refazer para edições não destrutivas.
 * Guarda snapshots do estado (pequenos objetos) com limite de itens.
 */
import { useCallback, useRef, useState } from 'react';

const LIMIT = 40;

export function useHistory(initial) {
    const [present, setPresent] = useState(initial);
    const pastRef = useRef([]);
    const futureRef = useRef([]);

    const canUndo = pastRef.current.length > 0;
    const canRedo = futureRef.current.length > 0;

    /** Define um novo estado, empilhando o anterior no histórico. */
    const set = useCallback(next => {
        pastRef.current = [...pastRef.current, present].slice(-LIMIT);
        futureRef.current = [];
        setPresent(next);
    }, [present]);

    /** Substitui o estado atual SEM criar entrada no histórico (arraste ao vivo). */
    const replace = useCallback(next => {
        setPresent(next);
    }, []);

    /** Empilha o estado atual no histórico (usado antes de um arraste). */
    const pushCurrent = useCallback(() => {
        pastRef.current = [...pastRef.current, present].slice(-LIMIT);
        futureRef.current = [];
    }, [present]);

    const undo = useCallback(() => {
        if (pastRef.current.length === 0) {
            return;
        }
        const previous = pastRef.current[pastRef.current.length - 1];
        pastRef.current = pastRef.current.slice(0, -1);
        futureRef.current = [present, ...futureRef.current].slice(-LIMIT);
        setPresent(previous);
    }, [present]);

    const redo = useCallback(() => {
        if (futureRef.current.length === 0) {
            return;
        }
        const next = futureRef.current[0];
        futureRef.current = futureRef.current.slice(1);
        pastRef.current = [...pastRef.current, present].slice(-LIMIT);
        setPresent(next);
    }, [present]);

    const reset = useCallback(next => {
        pastRef.current = [];
        futureRef.current = [];
        setPresent(next);
    }, []);

    return { present, set, replace, pushCurrent, undo, redo, reset, canUndo, canRedo };
}

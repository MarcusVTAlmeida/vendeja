/**
 * Histórico de desfazer/refazer para edições não destrutivas.
 * Guarda snapshots do estado (pequenos objetos) com limite de itens.
 */
import { useCallback, useRef, useState } from 'react';

const LIMIT = 40;

export function useHistory(initial) {
    const [present, setPresentState] = useState(initial);
    const pastRef = useRef([]);
    const futureRef = useRef([]);

    // referência para o valor atual (evitar closures obsoletos)
    const presentRef = useRef(initial);

    const canUndo = () => pastRef.current.length > 0;
    const canRedo = () => futureRef.current.length > 0;

    /** Define um novo estado, empilhando o anterior no histórico. Suporta função atualizadora. */
    const set = useCallback(next => {
        setPresentState(prev => {
            // empilha o valor anterior
            pastRef.current = [...pastRef.current, prev].slice(-LIMIT);
            futureRef.current = [];
            const newVal = typeof next === 'function' ? next(prev) : next;
            presentRef.current = newVal;
            return newVal;
        });
    }, []);

    /** Substitui o estado atual SEM criar entrada no histórico (arraste ao vivo). */
    const replace = useCallback(next => {
        const newVal = typeof next === 'function' ? next(presentRef.current) : next;
        setPresentState(newVal);
        presentRef.current = newVal;
    }, []);

    /** Empilha o estado atual no histórico (usado antes de um arraste). */
    const pushCurrent = useCallback(() => {
        pastRef.current = [...pastRef.current, presentRef.current].slice(-LIMIT);
        futureRef.current = [];
    }, []);

    const undo = useCallback(() => {
        if (pastRef.current.length === 0) return;
        const previous = pastRef.current[pastRef.current.length - 1];
        pastRef.current = pastRef.current.slice(0, -1);
        futureRef.current = [presentRef.current, ...futureRef.current].slice(-LIMIT);
        setPresentState(previous);
        presentRef.current = previous;
    }, []);

    const redo = useCallback(() => {
        if (futureRef.current.length === 0) return;
        const nextVal = futureRef.current[0];
        futureRef.current = futureRef.current.slice(1);
        pastRef.current = [...pastRef.current, presentRef.current].slice(-LIMIT);
        setPresentState(nextVal);
        presentRef.current = nextVal;
    }, []);

    const reset = useCallback(next => {
        pastRef.current = [];
        futureRef.current = [];
        const newVal = typeof next === 'function' ? next(presentRef.current) : next;
        setPresentState(newVal);
        presentRef.current = newVal;
    }, []);

    return { present, set, replace, pushCurrent, undo, redo, reset, canUndo: canUndo(), canRedo: canRedo() };
}

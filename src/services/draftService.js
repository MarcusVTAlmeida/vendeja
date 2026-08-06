/**
 * Persistência local do rascunho do assistente de criação.
 *
 * Salva o rascunho completo (fotos, informações, textos gerados, design)
 * no AsyncStorage, por usuário, para que o usuário não perca o progresso
 * ao fechar o app ou ficar offline. Apenas dados locais: nada é enviado
 * a nenhum servidor.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'vendeja-draft:';
/** Limite conservador por entrada do AsyncStorage (iOS ~6MB). */
const MAX_CHARS = 4 * 1024 * 1024;

export function draftKey(uid) {
    return `${KEY_PREFIX}${uid}`;
}

/** Carrega o rascunho salvo do usuário, ou `null` se não existir. */
export async function loadDraft(uid) {
    if (!uid) return null;
    try {
        const raw = await AsyncStorage.getItem(draftKey(uid));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return parsed;
    }
    catch (err) {
        console.warn('[VendeJa] Falha ao ler rascunho local:', err);
        return null;
    }
}

/**
 * Salva o rascunho do usuário. Se o conteúdo exceder o limite seguro,
 * degrada para uma versão leve (mantém textos/design e os metadados das
 * fotos, descartando apenas os blobs base64/data-URI pesados).
 */
export async function saveDraft(uid, draft) {
    if (!uid || !draft) return;
    try {
        let json = JSON.stringify(draft);
        if (json.length > MAX_CHARS) {
            const light = {
                ...draft,
                photos: (draft.photos || []).map(p => ({
                    uri: p.uri,
                    width: p.width,
                    height: p.height,
                    edits: p.edits,
                })),
            };
            json = JSON.stringify(light);
        }
        await AsyncStorage.setItem(draftKey(uid), json);
    }
    catch (err) {
        console.warn('[VendeJa] Falha ao salvar rascunho local:', err);
    }
}

/** Remove o rascunho salvo do usuário. */
export async function clearDraft(uid) {
    if (!uid) return;
    try {
        await AsyncStorage.removeItem(draftKey(uid));
    }
    catch (err) {
        console.warn('[VendeJa] Falha ao limpar rascunho local:', err);
    }
}

/**
 * Contexto do assistente de criação de anúncio.
 * Compartilha as etapas do wizard (fotos, informações, IA, design e arte)
 * entre as telas sem precisar trafegar objetos complexos por parâmetros.
 *
 * Fotos: cada item é `{ uri, base64, width, height, edits, editedUri }`.
 * - `uri` é sempre a foto ORIGINAL (nunca é alterada/destruída).
 * - `base64` é o JPEG redimensionado/comprimido entregue pelo image picker,
 *   usado pela Skia e nos uploads (o Android não lê `file://`).
 * - `edits` guarda os parâmetros não destrutivos (crop, rotação, ajustes).
 * - `editedUri` é a versão editada (data URI) gerada localmente quando o
 *   usuário aplica as edições.
 *
 * Rascunho offline: o estado é salvo em AsyncStorage por usuário
 * (debounce) e restaurado ao reabrir o app, para não perder progresso.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, } from 'react';
import { useAuth } from './AuthContext';
import { clearDraft, loadDraft, saveDraft } from '../services/draftService';
import { getSellerProfileSnapshot } from '../services/sellerService';
import { CONDITION_LABELS } from '../types/domain';
const DEFAULT_PRODUCT_INFO = {
    name: '',
    condition: 'usado_bom',
    usageTime: '',
    city: '',
    desiredPrice: '',
    accessories: '',
    defects: '',
};
const DEFAULT_DRAFT = {
    photos: [],
    productInfo: DEFAULT_PRODUCT_INFO,
    generated: null,
    generatedVersions: {},
    design: null,
    seller: null,
};
/** Rascunho vazio (não deve ser persistido). */
export function isDefaultDraft(draft) {
    if (!draft) return true;
    if ((draft.photos?.length ?? 0) > 0) return false;
    if (draft.generated || draft.design) return false;
    if (draft.generatedVersions && Object.keys(draft.generatedVersions).length > 0) return false;
    const info = draft.productInfo ?? {};
    return !info.name && !info.usageTime && !info.city && !info.desiredPrice && !info.accessories && !info.defects;
}
const CreateAdContext = createContext(undefined);
/** Normaliza um asset vindo do image picker para o modelo do app. */
export function normalizePhotoAsset(asset) {
    return {
        uri: asset.uri,
        base64: asset.base64 ?? null,
        width: asset.width ?? 0,
        height: asset.height ?? 0,
        edits: null,
        editedUri: null,
    };
}
export function CreateAdProvider({ children }) {
    const { user } = useAuth();
    const uid = user?.uid ?? null;
    const [draft, setDraft] = useState(DEFAULT_DRAFT);
    const [readyUid, setReadyUid] = useState(null);
    const [restored, setRestored] = useState(false);
    const [savePending, setSavePending] = useState(false);

    // Restaura o rascunho salvo quando o usuário muda. Enquanto `readyUid`
    // não bater com o `uid` atual, o salvamento fica suspenso para não
    // gravar o rascunho de outro usuário sob a chave errada.
    useEffect(() => {
        setDraft(DEFAULT_DRAFT);
        setRestored(false);
        setReadyUid(null);
        if (!uid) {
            return undefined;
        }
        let cancelled = false;
        async function restore() {
            // O rascunho é restaurado mesmo que o perfil do vendedor falhe
            // (ex.: offline) — o snapshot é apenas um complemento opcional.
            const saved = await loadDraft(uid).catch(() => null);
            let sellerSnapshot = null;
            try {
                sellerSnapshot = await getSellerProfileSnapshot(uid);
            }
            catch {
                sellerSnapshot = null;
            }
            if (cancelled) {
                return;
            }
            if (saved) {
                setDraft({ ...saved, seller: sellerSnapshot });
                setRestored(true);
            }
            else {
                setDraft(prev => ({ ...prev, seller: sellerSnapshot }));
            }
            setReadyUid(uid);
        }
        restore();
        return () => {
            cancelled = true;
        };
    }, [uid]);

    // Atualiza o snapshot do vendedor (nome/contato/logo) usado nas artes.
    const refreshSeller = useCallback(async () => {
        if (!uid) {
            return;
        }
        try {
            const snapshot = await getSellerProfileSnapshot(uid);
            setDraft(prev => ({ ...prev, seller: snapshot ?? null }));
        }
        catch {
            // ignora — o snapshot é opcional
        }
    }, [uid]);

    // Persiste o rascunho (debounce) após a restauração inicial.
    useEffect(() => {
        if (!uid || readyUid !== uid || isDefaultDraft(draft)) {
            return undefined;
        }
        setSavePending(true);
        const timer = setTimeout(() => {
            saveDraft(uid, draft);
            setSavePending(false);
        }, 500);
        return () => clearTimeout(timer);
    }, [draft, uid, readyUid]);

    const value = useMemo(() => ({
        draft,
        restored,
        savePending,
        refreshSeller,
        setPhotos: photos => setDraft(prev => ({ ...prev, photos })),
        setPhotoEdits: (index, patch) => setDraft(prev => {
            const photos = prev.photos.map((photo, i) => (i === index ? { ...photo, ...patch } : photo));
            return { ...prev, photos };
        }),
        setDesign: design => setDraft(prev => ({ ...prev, design })),
        setProductInfo: productInfo => setDraft(prev => ({ ...prev, productInfo })),
        setGenerated: generated => setDraft(prev => ({ ...prev, generated })),
        setGeneratedVersions: versions => setDraft(prev => ({ ...prev, generatedVersions: versions })),
        setGeneratedVersion: (key, version) => setDraft(prev => ({ ...prev, generatedVersions: { ...(prev.generatedVersions || {}), [key]: version } })),
        resetDraft: () => {
            setDraft(DEFAULT_DRAFT);
            setRestored(false);
            if (uid) {
                clearDraft(uid);
            }
        },
    }), [draft, restored, savePending, refreshSeller, uid]);
    return (<CreateAdContext.Provider value={value}>
      {children}
    </CreateAdContext.Provider>);
}
/** Hook de acesso ao estado do assistente de criação. */
export function useCreateAd() {
    const context = useContext(CreateAdContext);
    if (!context) {
        throw new Error('useCreateAd deve ser usado dentro de <CreateAdProvider>.');
    }
    return context;
}
/** Exportado para telas que montam o prompt da arte final. */
export { CONDITION_LABELS };

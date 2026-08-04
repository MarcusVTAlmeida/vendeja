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
 */
import React, { createContext, useContext, useMemo, useState, } from 'react';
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
};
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
    const [draft, setDraft] = useState(DEFAULT_DRAFT);
    const value = useMemo(() => ({
        draft,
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
        resetDraft: () => setDraft(DEFAULT_DRAFT),
    }), [draft]);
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

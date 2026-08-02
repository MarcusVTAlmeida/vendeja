/**
 * Contexto do assistente de criação de anúncio.
 * Compartilha as etapas do wizard (fotos, informações, IA e arte)
 * entre as telas sem precisar trafegar objetos complexos por parâmetros.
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
};
const CreateAdContext = createContext(undefined);
export function CreateAdProvider({ children }) {
    const [draft, setDraft] = useState(DEFAULT_DRAFT);
    const value = useMemo(() => ({
        draft,
        setPhotos: photos => setDraft(prev => ({ ...prev, photos })),
        setProductInfo: productInfo => setDraft(prev => ({ ...prev, productInfo })),
        setGenerated: generated => setDraft(prev => ({ ...prev, generated })),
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

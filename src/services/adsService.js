/**
 * Camada de acesso ao Firestore para os anúncios (API modular).
 * Toda leitura/escrita de anúncios passa por aqui.
 */
import { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, } from 'firebase/firestore';
import { db } from './firebase';
import { deletePhotosByPaths } from './storageService';
const ADS_COLLECTION = 'ads';
/** Converte um documento do Firestore no modelo de domínio `Ad`. */
function toAdModel(docData, id) {
    const createdAt = docData.createdAt;
    const updatedAt = docData.updatedAt;
    return {
        id,
        userId: String(docData.userId ?? ''),
        title: String(docData.title ?? ''),
        description: String(docData.description ?? ''),
        price: docData.price == null ? null : Number(docData.price),
        priceSuggestion: String(docData.priceSuggestion ?? ''),
        status: docData.status ?? 'disponivel',
        // New optional sale fields (backwards compatible)
        priceInitial: docData.priceInitial == null ? null : Number(docData.priceInitial),
        priceFinal: docData.priceFinal == null ? null : Number(docData.priceFinal),
        soldAt: (function () {
            if (docData.soldAt == null)
                return null;
            if (typeof docData.soldAt === 'number')
                return docData.soldAt;
            try {
                return docData.soldAt.toMillis();
            }
            catch (e) {
                return null;
            }
        })(),
        saleNotes: docData.saleNotes ?? null,
        saleChannel: docData.saleChannel ?? null,
        product: {
            name: String(docData.product?.name ?? ''),
            condition: docData.product
                ?.condition,
            usageTime: String(docData.product?.usageTime ?? ''),
            city: String(docData.product?.city ?? ''),
            desiredPrice: String(docData.product?.desiredPrice ?? ''),
            accessories: String(docData.product?.accessories ?? ''),
            defects: String(docData.product?.defects ?? ''),
        },
        photos: Array.isArray(docData.photos) ? docData.photos.map(String) : [],
        photoPaths: Array.isArray(docData.photoPaths)
            ? docData.photoPaths.map(String)
            : [],
        sellerProfile: docData.sellerProfile ?? null,
        likes: Number(docData.likes ?? 0),
        priceHistory: Array.isArray(docData.priceHistory)
            ? docData.priceHistory.map(entry => ({
                oldPrice: entry?.oldPrice == null ? null : Number(entry.oldPrice),
                newPrice: entry?.newPrice == null ? null : Number(entry.newPrice),
                changedAt: entry?.changedAt == null ? null : (typeof entry.changedAt === 'number' ? entry.changedAt : (entry.changedAt.toMillis ? entry.changedAt.toMillis() : null)),
            }))
            : [],
        createdAt: createdAt ? createdAt.toMillis() : Date.now(),
        updatedAt: updatedAt ? updatedAt.toMillis() : Date.now(),
    };
}
/** Ordena uma snapshot por data de criação (mais recentes primeiro). */
function snapshotToAds(snapshot) {
    return snapshot.docs.map(docSnapshot => toAdModel(docSnapshot.data(), docSnapshot.id));
}
/**
 * Cria um rascunho do anúncio sem fotos e retorna o `id` gerado.
 * As fotos são enviadas ao Storage em seguida e depois associadas.
 */
export async function createAdDraft(userId, data) {
    const docRef = await addDoc(collection(db, ADS_COLLECTION), {
        userId,
        ...data,
        photos: [],
        photoPaths: [],
        likes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    return docRef.id;
}
/** Salva as URLs das fotos e atualiza a data de modificação. */
export async function setAdPhotos(adId, photos, photoPaths) {
    await updateDoc(doc(db, ADS_COLLECTION, adId), {
        photos,
        photoPaths,
        updatedAt: serverTimestamp(),
    });
}
/** Atualiza campos parciais de um anúncio existente. */
export async function updateAd(adId, patch) {
    await updateDoc(doc(db, ADS_COLLECTION, adId), {
        ...patch,
        updatedAt: serverTimestamp(),
    });
}

/** Atualiza um anúncio e registra automaticamente o histórico de preço se houver mudança. */
export async function updateAdWithPriceHistory(adId, patch, oldPrice, newPrice) {
    const updateObj = { ...patch, updatedAt: serverTimestamp() };
    // only add history when prices differ (including null vs number)
    const oldVal = oldPrice == null ? null : Number(oldPrice);
    const newVal = newPrice == null ? null : Number(newPrice);
    if (oldVal !== newVal) {
        updateObj.priceHistory = arrayUnion({ oldPrice: oldVal, newPrice: newVal, changedAt: serverTimestamp() });
    }
    await updateDoc(doc(db, ADS_COLLECTION, adId), updateObj);
}

/** Exclui um anúncio e remove suas fotos do Storage. */
export async function deleteAd(ad) {
    await deletePhotosByPaths(ad.photoPaths);
    await deleteDoc(doc(db, ADS_COLLECTION, ad.id));
}
/**
 * Inscreve-se nas mudanças dos anúncios do usuário (tempo real),
 * ordenados do mais recente para o mais antigo.
 * Retorna a função que cancela a assinatura.
 */
export function subscribeToMyAds(userId, onAds, onError) {
    const q = query(collection(db, ADS_COLLECTION), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snapshot => onAds(snapshotToAds(snapshot)), error => onError(error));
}
/** Busca um anúncio único pelo id. Retorna `null` se não existir. */
export async function getAdById(adId) {
    const docSnapshot = await getDoc(doc(db, ADS_COLLECTION, adId));
    if (!docSnapshot.exists()) {
        return null;
    }
    return toAdModel(docSnapshot.data(), docSnapshot.id);
}
/** Busca todos os anúncios de um usuário (usado na exclusão de dados). */
export async function getMyAds(userId) {
    const q = query(collection(db, ADS_COLLECTION), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docSnapshot => toAdModel(docSnapshot.data(), docSnapshot.id));
}

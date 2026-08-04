/**
 * Serviço de upload de fotos para o Firebase Storage.
 *
 * PRIVACIDADE:
 * As fotos dos produtos são enviadas apenas para o Firebase Storage
 * do próprio usuário (necessário para persistir os anúncios).
 * Elas NUNCA são enviadas para serviços de IA generativa de imagem.
 */
import { deleteObject, getDownloadURL, ref, uploadBytes, } from 'firebase/storage';
import { storage } from './firebase';
/* global atob */
/**
 * Resolve um URI para um Blob compatível com o upload do Firebase.
 * Data URIs (base64) são decodificadas em JS: o Android não lê `file://`
 * via fetch, então fotos e arte trafegam como data URI neste app.
 */
async function uriToBlob(uri) {
    if (typeof uri === 'string' && uri.startsWith('data:')) {
        const mimeMatch = /^data:([^;,]+)/.exec(uri);
        const comma = uri.indexOf(',');
        const base64 = comma >= 0 ? uri.slice(comma + 1) : '';
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
            bytes[i] = binary.charCodeAt(i);
        }
        return new Blob([bytes], { type: mimeMatch ? mimeMatch[1] : 'image/jpeg' });
    }
    const response = await fetch(uri);
    return response.blob();
}
/**
 * Faz upload de uma foto local para `ads/{userId}/{adId}/photo_{index}.jpg`.
 * Retorna o caminho no Storage e a URL pública de download.
 */
export async function uploadProductPhoto(localUri, userId, adId, index) {
    const path = `ads/${userId}/${adId}/photo_${index}.jpg`;
    const storageRef = ref(storage, path);
    const blob = await uriToBlob(localUri);
    const metadata = { contentType: 'image/jpeg' };
    await uploadBytes(storageRef, blob, metadata);
    const url = await getDownloadURL(storageRef);
    return { path, url };
}

/** Upload da logo do vendedor para sellerProfiles/{userId}/logo.jpg */
export async function uploadSellerLogo(localUri, userId) {
    const path = `sellerProfiles/${userId}/logo.jpg`;
    const storageRef = ref(storage, path);
    const blob = await uriToBlob(localUri);
    const metadata = { contentType: 'image/jpeg' };
    await uploadBytes(storageRef, blob, metadata);
    const url = await getDownloadURL(storageRef);
    return { path, url };
}
/** Remove uma foto do Storage pelo caminho salvo no Firestore. */
export async function deletePhotoByPath(path) {
    if (!path) {
        return;
    }
    const photoRef = ref(storage, path);
    await deleteObject(photoRef);
}

/**
 * Faz upload da imagem da arte final (gerada localmente) para
 * `ads/{userId}/{adId}/art.jpg` e retorna caminho + URL pública.
 */
export async function uploadArtImage(localUri, userId, adId) {
    const path = `ads/${userId}/${adId}/art.jpg`;
    const storageRef = ref(storage, path);
    const blob = await uriToBlob(localUri);
    const metadata = { contentType: 'image/jpeg' };
    await uploadBytes(storageRef, blob, metadata);
    const url = await getDownloadURL(storageRef);
    return { path, url };
}
/** Remove várias fotos do Storage. Ignora erros por foto (arquivo já apagado). */
export async function deletePhotosByPaths(paths) {
    await Promise.all(paths.map(async (path) => {
        try {
            await deletePhotoByPath(path);
        }
        catch (error) {
            console.warn('[VendeJa] Erro ao excluir foto do Storage:', error);
        }
    }));
}

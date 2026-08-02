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
/** Resolve um URI local (file://) para um Blob compatível com upload. */
async function uriToBlob(uri) {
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
/** Remove uma foto do Storage pelo caminho salvo no Firestore. */
export async function deletePhotoByPath(path) {
    if (!path) {
        return;
    }
    const photoRef = ref(storage, path);
    await deleteObject(photoRef);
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

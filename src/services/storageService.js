/**
 * Serviço de upload de fotos para o Firebase Storage.
 *
 * PRIVACIDADE:
 * As fotos dos produtos são enviadas apenas para o Firebase Storage
 * do próprio usuário (necessário para persistir os anúncios).
 * Elas NUNCA são enviadas para serviços de IA generativa de imagem.
 *
 * MOTIVO DA IMPLEMENTAÇÃO PRÓPRIA DE UPLOAD:
 * O SDK web do Firebase Storage monta o corpo do upload com
 * `new Blob([string, Uint8Array, string])` (multipart). No React Native,
 * o `BlobManager` rejeita partes do tipo ArrayBuffer/ArrayBufferView com o
 * erro "Creating blobs from arraybuffer and arraybufferview are not
 * supported", então nenhuma função do SDK (uploadString, uploadBytes,
 * uploadBytesResumable) funciona no Hermes. Por isso o upload é feito
 * diretamente na REST API de resumable upload do Firebase Storage,
 * enviando os bytes crus via XMLHttpRequest (o RN converte `Uint8Array`
 * para binário nativamente, sem Blob).
 */
import { deleteObject, getDownloadURL, ref } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
import { firebaseApp, storage } from './firebase';

/** Devolve um ID token do usuário autenticado para autorizar o upload. */
function getAuthToken() {
    const user = getAuth(firebaseApp).currentUser;
    if (!user) {
        throw new Error('Usuário não autenticado.');
    }
    return user.getIdToken();
}

/** Infere o Content-Type a partir da extensão do caminho no Storage. */
function contentTypeForPath(path) {
    if (/\.png$/i.test(path)) {
        return 'image/png';
    }
    if (/\.webp$/i.test(path)) {
        return 'image/webp';
    }
    if (/\.jpe?g$/i.test(path)) {
        return 'image/jpeg';
    }
    return 'application/octet-stream';
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decodifica base64 para bytes (implementação própria, sem depender de globais). */
function base64ToBytes(base64) {
    /* eslint-disable no-bitwise */
    const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
    const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
    const bytes = new Uint8Array((clean.length * 3) / 4 - padding);
    let index = 0;
    let buffer = 0;
    let bits = 0;
    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (ch === '=') {
            break;
        }
        buffer = (buffer << 6) | BASE64_ALPHABET.indexOf(ch);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes[index++] = (buffer >> bits) & 0xff;
        }
    }
    return bytes;
    /* eslint-enable no-bitwise */
}

/** Converte um URI local ou data URL em bytes + contentType. */
function uriToBytes(uri) {
    if (typeof uri === 'string' && uri.startsWith('data:')) {
        const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(uri);
        if (!match) {
            return Promise.reject(new Error('Data URL inválida.'));
        }
        return Promise.resolve({
            bytes: base64ToBytes(match[3]),
            contentType: match[1] || 'application/octet-stream',
        });
    }
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', uri, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => {
            if (xhr.status !== 200) {
                reject(new Error(`Não foi possível ler o arquivo (${xhr.status}).`));
                return;
            }
            resolve({
                bytes: new Uint8Array(xhr.response),
                contentType: 'application/octet-stream',
            });
        };
        xhr.onerror = () => reject(new Error(`Não foi possível ler o arquivo: ${uri}`));
        xhr.send();
    });
}

/** Requisição XMLHttpRequest simples que resolve { status, headers, body }. */
function request(method, url, headers, body) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        Object.keys(headers).forEach((name) => {
            xhr.setRequestHeader(name, headers[name]);
        });
        xhr.onload = () => resolve({
            status: xhr.status,
            headers: xhr.getAllResponseHeaders(),
            body: xhr.responseText,
        });
        xhr.onerror = () => reject(new Error(`Falha de rede em ${method} ${url}`));
        xhr.send(body);
    });
}

/** Converte o cabeçalho bruto em objeto (chaves em minúsculas). */
function parseHeaders(raw) {
    const headers = {};
    String(raw || '').split(/\r?\n/).forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) {
            headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
        }
    });
    return headers;
}

/**
 * Sobe bytes para um `StorageReference` usando a REST API de resumable
 * upload do Firebase Storage, sem depender do Blob do SDK (incompatível
 * com o Hermes). O body final é um `Uint8Array`, que o React Native
 * converte para binário nativamente.
 */
async function uploadBytes(storageRef, bytes, contentType) {
    const bucket = firebaseApp.options.storageBucket;
    const token = await getAuthToken();
    const baseUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o`;

    const startResponse = await request('POST',
        `${baseUrl}?name=${encodeURIComponent(storageRef.fullPath)}&uploadType=resumable`,
        {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Goog-Upload-Protocol': 'resumable',
            'X-Goog-Upload-Command': 'start',
            'X-Goog-Upload-Header-Content-Length': String(bytes.byteLength),
            'X-Goog-Upload-Header-Content-Type': contentType,
        },
        JSON.stringify({ contentType, name: storageRef.fullPath }),
    );

    const startHeaders = parseHeaders(startResponse.headers);
    let uploadUrl = startHeaders['x-goog-upload-url'];
    if (!uploadUrl && startResponse.body) {
        try {
            uploadUrl = JSON.parse(startResponse.body).uploadUrl;
        }
        catch (error) {
            // sem URL no corpo — valida pelo status abaixo
        }
    }
    if (!uploadUrl) {
        throw new Error(`Falha ao iniciar o upload (status ${startResponse.status}).`);
    }

    const uploadResponse = await request('PUT', uploadUrl,
        {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/octet-stream',
            'X-Goog-Upload-Command': 'upload, finalize',
            'X-Goog-Upload-Offset': '0',
        },
        bytes,
    );
    if (uploadResponse.status < 200 || uploadResponse.status >= 300) {
        throw new Error(`Falha ao enviar o arquivo (status ${uploadResponse.status}).`);
    }
}

/** Sobe um arquivo a partir de um URI ou data URL, sem usar Blob. */
async function uploadFromUri(storageRef, uri, metadata) {
    const { bytes, contentType } = await uriToBytes(uri);
    const resolvedType = (metadata && metadata.contentType) || contentType
        || contentTypeForPath(storageRef.fullPath);
    await uploadBytes(storageRef, bytes, resolvedType);
}

/**
 * Faz upload de uma foto local para `ads/{userId}/{adId}/photo_{index}.jpg`.
 * Retorna o caminho no Storage e a URL pública de download.
 */
export async function uploadProductPhoto(localUri, userId, adId, index) {
    const path = `ads/${userId}/${adId}/photo_${index}.jpg`;
    const storageRef = ref(storage, path);
    const metadata = { contentType: contentTypeForPath(path) };
    await uploadFromUri(storageRef, localUri, metadata);
    const url = await getDownloadURL(storageRef);
    return { path, url };
}

/** Upload da logo do vendedor para sellerProfiles/{userId}/logo.jpg */
export async function uploadSellerLogo(localUri, userId) {
    const path = `sellerProfiles/${userId}/logo.jpg`;
    const storageRef = ref(storage, path);
    const metadata = { contentType: contentTypeForPath(path) };
    await uploadFromUri(storageRef, localUri, metadata);
    const url = await getDownloadURL(storageRef);
    return { path, url };
}

/** Remove uma foto do Storage pelo caminho salvo no Firestore. */
export async function deletePhotoByPath(path) {
    if (!path) {
        return;
    }
    const photoRef = ref(storage, path);
    try {
        await deleteObject(photoRef);
    }
    catch (err) {
        // não falhar crítico — loga e segue
        console.warn('[VendeJa] Erro ao excluir foto no Storage:', err);
    }
}

/**
 * Faz upload da imagem da arte final (gerada localmente) para
 * `ads/{userId}/{adId}/art.jpg` e retorna caminho + URL pública.
 */
export async function uploadArtImage(localUri, userId, adId) {
    const path = `ads/${userId}/${adId}/art.jpg`;
    const storageRef = ref(storage, path);
    const metadata = { contentType: contentTypeForPath(path) };
    await uploadFromUri(storageRef, localUri, metadata);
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

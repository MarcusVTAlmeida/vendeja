/**
 * Carregamento de fotos para a Skia de forma nativa e offline.
 *
 * No Android a Skia não lê URIs `file://` (usa URL.openConnection() e
 * retorna null em falha), o que deixava o fundo cinza no design. A solução
 * é usar os bytes JPEG que o image picker já entrega redimensionados/
 * comprimidos em base64: `Skia.Data.fromBytes` decodifica no nativo sem
 * tocar no sistema de arquivos.
 */
import { useMemo } from 'react';
import { useImage } from '@shopify/react-native-skia';
/* global atob */

/** Converte um JPEG em base64 para Uint8Array (entrada aceita pela Skia). */
export function base64ToBytes(base64) {
    if (typeof base64 !== 'string' || base64.length === 0) {
        return null;
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

/**
 * SkImage de uma foto do anúncio. Usa a versão editada (`editedUri`, data URI)
 * quando existir; senão os bytes originais (base64) e, como último recurso,
 * a URI original. Tudo decodificado localmente, sem tocar no sistema de arquivos.
 */
export function usePhotoImage(photo) {
    const editedBase64 = typeof photo?.editedUri === 'string' && photo.editedUri.includes(',')
        ? photo.editedUri.split(',')[1]
        : null;
    const base64 = editedBase64 ?? photo?.base64 ?? null;
    const bytes = useMemo(() => (base64 ? base64ToBytes(base64) : null), [base64]);
    return useImage(bytes ?? photo?.uri ?? null);
}

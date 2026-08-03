/**
 * Serviço de compartilhamento do anúncio.
 * - Copia o texto completo para a área de transferência.
 * - Compartilha a imagem da arte final (gerada localmente).
 * - Compartilha imagem + texto diretamente no WhatsApp.
 *
 * Cancelamentos do usuário são retornados como `{ canceled: true }`
 * em vez de erro, para as telas não mostrarem falha nesse caso.
 */
import Clipboard from '@react-native-clipboard/clipboard';
import Share, { Social } from 'react-native-share';
import { formatPrice } from '../utils/format';
/** True quando um resultado/erro do share corresponde a um cancelamento. */
export function isShareCanceled(resultOrError) {
    const message = String(resultOrError?.message ?? '');
    return resultOrError?.success === false
        || resultOrError?.dismissedAction === true
        || message.includes('User did not share')
        || message.toLowerCase().includes('cancel');
}
/** Monta o texto completo do anúncio para copiar ou compartilhar. */
export function buildAdText(data) {
    const lines = [];
    lines.push(data.title);
    lines.push('');
    lines.push(data.description);
    lines.push('');
    const priceLabel = data.price != null ? formatPrice(data.price) : '';
    if (priceLabel) {
        lines.push(`Preço: ${priceLabel}`);
    }
    if (data.condition) {
        lines.push(`Estado: ${data.condition}`);
    }
    if (data.city) {
        lines.push(`Local: ${data.city}`);
    }
    if (data.usageTime) {
        lines.push(`Tempo de uso: ${data.usageTime}`);
    }
    if (data.accessories) {
        lines.push(`Acessórios inclusos: ${data.accessories}`);
    }
    if (data.defects) {
        lines.push(`Defeitos: ${data.defects}`);
    }
    lines.push('');
    lines.push('Chame no WhatsApp para mais informações!');
    return lines.join('\n');
}
/** Copia o texto do anúncio para a área de transferência. */
export async function copyAdText(text) {
    await Clipboard.setString(text);
}
/**
 * Compartilha a imagem da arte final com um texto opcional.
 * Abre o painel de compartilhamento do sistema (permite escolher apps).
 * Cancelamento pelo usuário é tratado como resultado, não erro.
 */
export async function shareAdImage(uri, message, type = 'image/png') {
    const options = {
        url: uri,
        type,
    };
    if (message) {
        options.message = message;
    }
    try {
        const result = await Share.open(options);
        return result?.success === false ? { canceled: true } : result;
    }
    catch (error) {
        if (isShareCanceled(error)) {
            return { canceled: true };
        }
        throw error;
    }
}
/**
 * Compartilha a imagem da arte + texto diretamente no WhatsApp.
 * Requer o WhatsApp instalado no dispositivo.
 */
export async function shareOnWhatsApp(uri, message) {
    try {
        const result = await Share.shareSingle({
            social: Social.Whatsapp,
            url: uri,
            message,
        });
        return result?.success === false ? { canceled: true } : result;
    }
    catch (error) {
        if (isShareCanceled(error)) {
            return { canceled: true };
        }
        throw error;
    }
}

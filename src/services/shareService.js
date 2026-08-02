/**
 * Serviço de compartilhamento do anúncio.
 * - Copia o texto completo para a área de transferência.
 * - Compartilha a imagem da arte final (gerada localmente).
 * - Compartilha imagem + texto diretamente no WhatsApp.
 */
import Clipboard from '@react-native-clipboard/clipboard';
import Share, { Social } from 'react-native-share';
import { formatPrice } from '../utils/format';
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
 */
export async function shareAdImage(uri, message) {
    const options = {
        url: uri,
        type: 'image/png',
    };
    if (message) {
        options.message = message;
    }
    await Share.open(options);
}
/**
 * Compartilha a imagem da arte + texto diretamente no WhatsApp.
 * Requer o WhatsApp instalado no dispositivo.
 */
export async function shareOnWhatsApp(uri, message) {
    await Share.shareSingle({
        social: Social.Whatsapp,
        url: uri,
        message,
    });
}

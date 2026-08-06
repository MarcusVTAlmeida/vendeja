/**
 * Modelo do editor de design da arte final.
 * Tudo é local: a arte é composta no dispositivo com Skia + React Native
 * e exportada com react-native-view-shot (nenhuma IA de imagem é usada).
 */
import { CONDITION_LABELS } from '../types/domain';
import { formatPrice, parsePriceToNumber } from '../utils/format';

/** Formatos de saída da arte. 'original' usa a proporção da foto de capa. */
export const FORMATS = [
    { id: 'square', name: 'Quadrado 1:1', width: 1080, height: 1080, ratio: 1 },
    { id: 'portrait', name: 'Retrato 4:5', width: 1080, height: 1350, ratio: 4 / 5 },
    { id: 'vertical', name: 'Vertical 9:16', width: 1080, height: 1920, ratio: 9 / 16 },
    { id: 'original', name: 'Original', width: 1080, height: 1080, ratio: 0 },
];

export const formatById = id => FORMATS.find(f => f.id === id) ?? FORMATS[0];

/** Corresponde os papéis aos textos derivados dos dados do anúncio. */
export const BOUND_ROLES = ['title', 'price', 'location', 'condition', 'cta', 'seller', 'sellerContact', 'promo'];

/** Rótulo amigável de cada papel para a interface. */
export const ROLE_LABELS = {
    title: 'Título',
    price: 'Preço',
    location: 'Localização',
    condition: 'Estado',
    seller: 'Vendedor',
    sellerContact: 'Contato',
    promo: 'Promoção',
    badge: 'Selo',
    cta: 'Chamada (CTA)',
    brand: 'Logo (texto)',
    watermark: 'Marca d\u2019água',
    logo: 'Logo (imagem)',
    custom: 'Texto livre',
};

/** Opções de fundo sólido para a arte. */
export const BG_COLORS = [
    '#FFFFFF', '#F8FAFC', '#F1F5F9', '#E2E8F0', '#0F172A', '#111827',
    '#16A34A', '#15803D', '#2563EB', '#7C3AED', '#DC2626', '#F97316',
];

/** Gradientes predefinidos para a arte. */
export const GRADIENTS = [
    { name: 'Verdão', colors: ['#16A34A', '#15803D'], angle: 135 },
    { name: 'Fogo', colors: ['#DC2626', '#F97316'], angle: 135 },
    { name: 'Noite', colors: ['#0F172A', '#334155'], angle: 180 },
    { name: 'Noite > Verde', colors: ['#111827', '#16A34A'], angle: 180 },
    { name: 'Roxo', colors: ['#7C3AED', '#2563EB'], angle: 135 },
    { name: 'Sol', colors: ['#F97316', '#FFD166'], angle: 135 },
];

/** Cores sugeridas para textos na arte. */
export const TEXT_COLORS = [
    '#0F172A', '#FFFFFF', '#16A34A', '#15803D', '#DC2626', '#2563EB',
    '#7C3AED', '#F97316', '#FFD166', '#64748B',
];

/** Opções de moldura (fração da largura). */
export const FRAME_OPTIONS = [
    { id: 'none', name: 'Sem moldura', width: 0 },
    { id: 'fina', name: 'Fina', width: 0.008 },
    { id: 'grossa', name: 'Grossa', width: 0.02 },
];

let uidCounter = 0;
function uid() {
    uidCounter += 1;
    return `el_${Date.now().toString(36)}_${uidCounter}`;
}

/** Texto de contato do vendedor a partir do snapshot do perfil. */
export function sellerContactText(seller = {}) {
    const parts = [];
    if (seller.whatsapp) parts.push(seller.whatsapp);
    if (seller.instagram) parts.push(seller.instagram);
    if (seller.city) parts.push(seller.city);
    return parts.join(' \u2022 ');
}

/**
 * Monta o texto da promoção a partir do histórico de preços.
 * Só retorna texto quando existe uma queda real de preço registrada
 * (o usuário nunca digita o preço antigo manualmente).
 */
export function buildPromoText(priceHistory) {
    const entries = Array.isArray(priceHistory) ? priceHistory : [];
    const last = entries[entries.length - 1];
    if (!last || last.oldPrice == null || last.newPrice == null) {
        return '';
    }
    const oldPrice = Number(last.oldPrice);
    const newPrice = Number(last.newPrice);
    if (!Number.isFinite(oldPrice) || !Number.isFinite(newPrice) || oldPrice <= newPrice) {
        return '';
    }
    return `De ${formatPrice(oldPrice)} por ${formatPrice(newPrice)}`;
}

/** Monta os dados de texto exibidos na arte a partir do rascunho. */
export function buildArtData(draft) {
    const g = draft.generated ?? {};
    const p = draft.productInfo ?? {};
    const seller = draft.seller ?? {};
    const suggested = g.priceSuggestion ? String(g.priceSuggestion).trim() : '';
    const desired = parsePriceToNumber(p.desiredPrice);
    const priceText = suggested || (desired ? formatPrice(desired) : '') || 'Preço sob consulta';
    return {
        title: g.title ?? '',
        description: g.description ?? '',
        price: priceText,
        location: p.city ?? '',
        condition: CONDITION_LABELS[p.condition] ?? '',
        cta: 'Chame no WhatsApp',
        watermark: '@VendeJá',
        seller: seller.displayName ?? '',
        sellerContact: sellerContactText(seller),
        promo: draft.promo ?? '',
    };
}

/**
 * Monta os dados de texto da arte a partir de um anúncio salvo
 * (fluxo de edição): inclui a identidade do vendedor e a promoção
 * derivada do histórico de preços, quando houver queda real.
 */
export function buildAdArtData(ad) {
    const product = ad.product ?? {};
    const seller = ad.sellerProfile ?? {};
    const priceText = ad.price != null ? formatPrice(Number(ad.price)) : (ad.priceSuggestion || 'Preço sob consulta');
    return {
        title: ad.title ?? '',
        description: ad.description ?? '',
        price: priceText,
        location: product.city ?? '',
        condition: CONDITION_LABELS[product.condition] ?? '',
        cta: 'Chame no WhatsApp',
        watermark: '@VendeJá',
        seller: seller.displayName ?? '',
        sellerContact: sellerContactText(seller),
        promo: buildPromoText(ad.priceHistory),
    };
}

/** Texto exibido por um elemento: papéis ligados vêm dos dados do anúncio. */
export function resolveElementText(role, data, element) {
    if (role === 'title') return data.title || 'Título do produto';
    if (role === 'price') return data.price;
    if (role === 'location') return data.location || '';
    if (role === 'condition') return data.condition || '';
    if (role === 'seller') return data.seller || '';
    if (role === 'sellerContact') return data.sellerContact || '';
    if (role === 'promo') return data.promo || '';
    if (role === 'cta') return element.text ?? data.cta;
    return element.text ?? '';
}

/** Elemento padrão para um papel, baseado no template selecionado. */
export function createElement(templateDef, role, overrides = {}, data = {}) {
    const fromTemplate = templateDef.elements.find(e => e.role === role) ?? {};
    return {
        id: uid(),
        role,
        kind: fromTemplate.kind ?? 'text',
        x: 0.05,
        y: 0.6,
        w: 0.9,
        h: 0.08,
        fontSize: 0.05,
        color: '#0F172A',
        weight: '800',
        align: 'left',
        opacity: 1,
        rotation: 0,
        bg: '#16A34A',
        radius: 0,
        imageUri: null,
        text: role === 'badge' ? 'OFERTA' : role === 'brand' ? 'VendeJá' : role === 'watermark' ? '@VendeJá' : role === 'cta' ? (data.cta ?? 'Chame no WhatsApp') : '',
        ...fromTemplate,
        ...overrides,
    };
}

/** Lista de papéis que podem ser adicionados manualmente. */
export const ADDABLE_ROLES = [
    { role: 'title', name: 'Título' },
    { role: 'price', name: 'Preço' },
    { role: 'location', name: 'Localização' },
    { role: 'condition', name: 'Estado' },
    { role: 'seller', name: 'Vendedor' },
    { role: 'sellerContact', name: 'Contato' },
    { role: 'promo', name: 'Promoção' },
    { role: 'badge', name: 'Selo' },
    { role: 'cta', name: 'Chamada' },
    { role: 'custom', name: 'Texto livre' },
    { role: 'brand', name: 'Logo texto' },
    { role: 'logo', name: 'Logo imagem' },
    { role: 'watermark', name: 'Marca d\u2019água' },
];

/** Reordena elementos: move para frente/trás da pilha de desenho. */
export function moveElement(elements, id, direction) {
    const index = elements.findIndex(e => e.id === id);
    if (index === -1) {
        return elements;
    }
    const next = [...elements];
    const target = direction === 'back' ? index - 1 : index + 1;
    if (target < 0 || target >= next.length) {
        return elements;
    }
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    return next;
}

/** Remove um elemento pelo id. */
export function removeElement(elements, id) {
    return elements.filter(e => e.id !== id);
}

/** Atualiza um elemento específico. */
export function updateElement(elements, id, patch) {
    return elements.map(e => (e.id === id ? { ...e, ...patch } : e));
}

/** Converte ângulo para radianos (uso no Skia). */
export function toRadians(degrees) {
    return (degrees * Math.PI) / 180;
}

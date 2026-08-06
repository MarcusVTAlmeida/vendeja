/**
 * Templates de arte final. As posições são frações da tela (0..1),
 * permitindo renderizar o mesmo layout em qualquer formato/proporção.
 */

export const ART_TEMPLATES = [
    {
        id: 'minimal',
        name: 'Minimalista',
        background: { type: 'solid', color: '#FFFFFF' },
        frame: null,
        photo: { x: 0, y: 0, w: 1, h: 0.58, radius: 0 },
        elements: [
            { role: 'title', kind: 'text', x: 0.05, y: 0.63, w: 0.9, h: 0.12, fontSize: 0.055, color: '#0F172A', weight: '800', align: 'left' },
            { role: 'price', kind: 'text', x: 0.05, y: 0.73, w: 0.9, h: 0.09, fontSize: 0.062, color: '#16A34A', weight: '800', align: 'left' },
            { role: 'condition', kind: 'text', x: 0.05, y: 0.8, w: 0.55, h: 0.05, fontSize: 0.028, color: '#64748B', weight: '600', align: 'left' },
            { role: 'location', kind: 'text', x: 0.55, y: 0.8, w: 0.4, h: 0.05, fontSize: 0.028, color: '#64748B', weight: '600', align: 'right' },
            { role: 'promo', kind: 'text', x: 0.05, y: 0.845, w: 0.9, h: 0.045, fontSize: 0.03, color: '#DC2626', weight: '800', align: 'left' },
            { role: 'seller', kind: 'text', x: 0.05, y: 0.9, w: 0.7, h: 0.035, fontSize: 0.022, color: '#64748B', weight: '600', align: 'left' },
            { role: 'sellerContact', kind: 'text', x: 0.05, y: 0.935, w: 0.62, h: 0.03, fontSize: 0.018, color: '#94A3B8', align: 'left' },
            { role: 'watermark', kind: 'text', x: 0.7, y: 0.94, w: 0.26, h: 0.04, fontSize: 0.024, color: '#94A3B8', align: 'right', opacity: 0.9 },
        ],
    },
    {
        id: 'oferta',
        name: 'Oferta',
        background: { type: 'gradient', colors: ['#DC2626', '#F97316'], angle: 135 },
        frame: { color: '#FFFFFF', width: 0.012, radius: 0.02 },
        photo: { x: 0.06, y: 0.07, w: 0.88, h: 0.5, radius: 0.02 },
        elements: [
            { role: 'badge', kind: 'badge', x: 0.06, y: 0.035, w: 0.32, h: 0.055, fontSize: 0.034, color: '#FFFFFF', bg: '#7C3AED', radius: 0.028, rotation: -6, text: 'OFERTA' },
            { role: 'title', kind: 'text', x: 0.06, y: 0.6, w: 0.88, h: 0.12, fontSize: 0.056, color: '#FFFFFF', weight: '800', align: 'left' },
            { role: 'price', kind: 'text', x: 0.06, y: 0.7, w: 0.88, h: 0.09, fontSize: 0.07, color: '#FFD166', weight: '800', align: 'left' },
            { role: 'condition', kind: 'text', x: 0.06, y: 0.78, w: 0.88, h: 0.05, fontSize: 0.028, color: 'rgba(255,255,255,0.92)', weight: '600', align: 'left' },
            { role: 'promo', kind: 'text', x: 0.06, y: 0.84, w: 0.88, h: 0.045, fontSize: 0.032, color: '#FFD166', weight: '800', align: 'left' },
            { role: 'seller', kind: 'text', x: 0.06, y: 0.89, w: 0.7, h: 0.035, fontSize: 0.024, color: 'rgba(255,255,255,0.95)', weight: '600', align: 'left' },
            { role: 'sellerContact', kind: 'text', x: 0.06, y: 0.93, w: 0.6, h: 0.03, fontSize: 0.02, color: 'rgba(255,255,255,0.85)', align: 'left' },
            { role: 'watermark', kind: 'text', x: 0.68, y: 0.93, w: 0.28, h: 0.04, fontSize: 0.024, color: 'rgba(255,255,255,0.85)', align: 'right' },
        ],
    },
    {
        id: 'loja',
        name: 'Loja',
        background: { type: 'solid', color: '#F1F5F9' },
        frame: null,
        photo: { x: 0.05, y: 0.17, w: 0.9, h: 0.5, radius: 0.015 },
        elements: [
            { role: 'shape', kind: 'shape', x: 0, y: 0, w: 1, h: 0.14, bg: '#15803D', locked: true, text: '', fontSize: 0.01, color: '#15803D' },
            { role: 'brand', kind: 'text', x: 0.06, y: 0.045, w: 0.5, h: 0.06, fontSize: 0.042, color: '#FFFFFF', weight: '800', align: 'left', text: 'VendeJá' },
            { role: 'seller', kind: 'text', x: 0.56, y: 0.045, w: 0.38, h: 0.035, fontSize: 0.024, color: '#FFFFFF', weight: '700', align: 'right' },
            { role: 'sellerContact', kind: 'text', x: 0.56, y: 0.085, w: 0.38, h: 0.03, fontSize: 0.018, color: 'rgba(255,255,255,0.85)', align: 'right' },
            { role: 'title', kind: 'text', x: 0.06, y: 0.7, w: 0.88, h: 0.1, fontSize: 0.052, color: '#0F172A', weight: '800', align: 'left' },
            { role: 'price', kind: 'text', x: 0.06, y: 0.79, w: 0.5, h: 0.08, fontSize: 0.062, color: '#15803D', weight: '800', align: 'left' },
            { role: 'condition', kind: 'text', x: 0.06, y: 0.865, w: 0.5, h: 0.045, fontSize: 0.026, color: '#64748B', weight: '600', align: 'left' },
            { role: 'location', kind: 'text', x: 0.5, y: 0.865, w: 0.44, h: 0.045, fontSize: 0.026, color: '#64748B', weight: '600', align: 'right' },
            { role: 'promo', kind: 'text', x: 0.06, y: 0.91, w: 0.88, h: 0.04, fontSize: 0.026, color: '#DC2626', weight: '800', align: 'left' },
            { role: 'watermark', kind: 'text', x: 0.72, y: 0.955, w: 0.24, h: 0.035, fontSize: 0.022, color: '#94A3B8', align: 'right', opacity: 0.9 },
        ],
    },
    {
        id: 'stories',
        name: 'Stories',
        background: { type: 'gradient', colors: ['#111827', '#16A34A'], angle: 180 },
        frame: { color: '#FFFFFF', width: 0.008, radius: 0.02 },
        photo: { x: 0.08, y: 0.16, w: 0.84, h: 0.52, radius: 0.03 },
        elements: [
            { role: 'seller', kind: 'text', x: 0.1, y: 0.035, w: 0.55, h: 0.035, fontSize: 0.022, color: '#FFFFFF', weight: '700', align: 'left' },
            { role: 'sellerContact', kind: 'text', x: 0.1, y: 0.075, w: 0.55, h: 0.03, fontSize: 0.018, color: 'rgba(255,255,255,0.85)', align: 'left' },
            { role: 'badge', kind: 'badge', x: 0.68, y: 0.13, w: 0.26, h: 0.05, fontSize: 0.028, color: '#FFFFFF', bg: '#DC2626', radius: 0.025, rotation: 4, text: 'NOVO' },
            { role: 'title', kind: 'text', x: 0.1, y: 0.68, w: 0.8, h: 0.11, fontSize: 0.062, color: '#FFFFFF', weight: '800', align: 'left' },
            { role: 'price', kind: 'text', x: 0.1, y: 0.79, w: 0.8, h: 0.08, fontSize: 0.066, color: '#FFD166', weight: '800', align: 'left' },
            { role: 'condition', kind: 'text', x: 0.1, y: 0.87, w: 0.8, h: 0.045, fontSize: 0.027, color: 'rgba(255,255,255,0.85)', weight: '600', align: 'left' },
            { role: 'promo', kind: 'text', x: 0.1, y: 0.925, w: 0.56, h: 0.035, fontSize: 0.028, color: '#FFD166', weight: '800', align: 'left' },
            { role: 'watermark', kind: 'text', x: 0.7, y: 0.955, w: 0.26, h: 0.035, fontSize: 0.022, color: 'rgba(255,255,255,0.8)', align: 'right' },
        ],
    },
];

export const templateById = id => ART_TEMPLATES.find(t => t.id === id) ?? ART_TEMPLATES[0];

/** Monta o estado de design inicial a partir de um template. */
export function createDesign(templateId, data) {
    const template = templateById(templateId);
    const elements = template.elements.map(roleDef => ({
        id: uidLocal(),
        ...roleDef,
        text: roleDef.text ?? defaultText(roleDef.role, data),
    }));
    return {
        format: 'portrait',
        template: template.id,
        background: { ...template.background },
        frame: template.frame ? { ...template.frame } : null,
        photo: { ...template.photo },
        removeBackground: false,
        removeBgTolerance: 0.14,
        elements,
        logoImageUri: null,
    };
}

let uidCounter = 0;
function uidLocal() {
    uidCounter += 1;
    return `tpl_${Date.now().toString(36)}_${uidCounter}`;
}

function defaultText(role, data) {
    if (role === 'badge') return 'OFERTA';
    if (role === 'brand') return 'VendeJá';
    if (role === 'watermark') return '@VendeJá';
    return '';
}

/**
 * Aplica um template ao design, preservando o texto digitado pelo usuário
 * nos papéis livres e os dados de conteúdo dos papéis ligados.
 */
export function applyTemplate(design, templateId, data) {
    const template = templateById(templateId);
    const freeRoles = new Map(design.elements.map(e => [e.role, e.text]));
    const elements = template.elements.map(roleDef => ({
        id: uidLocal(),
        ...roleDef,
        text: roleDef.text ?? freeRoles.get(roleDef.role) ?? defaultText(roleDef.role, data),
    }));
    return {
        ...design,
        template: template.id,
        background: { ...template.background },
        frame: template.frame ? { ...template.frame } : null,
        photo: { ...template.photo },
        elements,
    };
}

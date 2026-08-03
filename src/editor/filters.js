/**
 * Filtros e ajustes de edição de foto (100% locais).
 *
 * Todos os ajustes são NÃO destrutivos: a foto original nunca é alterada.
 * As matrizes de cor 4x5 (20 valores) são aplicadas no Skia via ColorMatrix.
 */

/** Estado padrão de edição de uma foto. */
export const DEFAULT_EDITS = {
    rotation: 0,
    crop: null,
    pan: { x: 0, y: 0 },
    zoom: 1,
    brightness: 1,
    contrast: 1,
    saturation: 1,
    exposure: 0,
    sharpen: 0,
    tint: null,
    preset: 'original',
    flipH: false,
    flipV: false,
};

/** Filtros predefinidos exibidos como chips no editor. */
export const FILTER_PRESETS = [
    { id: 'original', name: 'Original', adjust: {} },
    { id: 'vivid', name: 'Vívido', adjust: { saturation: 1.3, contrast: 1.08 } },
    { id: 'warm', name: 'Quente', adjust: { saturation: 1.06, contrast: 1.03, tint: 'warm' } },
    { id: 'cool', name: 'Frio', adjust: { saturation: 0.96, contrast: 1.03, tint: 'cool' } },
    { id: 'mellow', name: 'Suave', adjust: { saturation: 0.82, contrast: 0.95, brightness: 1.05 } },
    { id: 'noir', name: 'Noir', adjust: { saturation: 0, contrast: 1.18, brightness: 0.97 } },
    { id: 'bright', name: 'Claro', adjust: { brightness: 1.12, saturation: 1.05 } },
    { id: 'dramatic', name: 'Dramático', adjust: { contrast: 1.25, saturation: 0.9, brightness: 0.95, sharpen: 0.12 } },
];

/** Aplica os parâmetros de um preset sobre um estado de edição. */
export function applyPreset(edits, presetId) {
    const preset = FILTER_PRESETS.find(p => p.id === presetId) ?? FILTER_PRESETS[0];
    return {
        ...edits,
        ...preset.adjust,
        preset: preset.id,
    };
}

/** Matriz identidade 4x5 (R,G,B,A + offset). */
function identity4x5() {
    return [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
}

/** Multiplicação afim de duas matrizes 4x5 (tratadas como 5x5). */
function multiply4x5(a, b) {
    const out = new Array(20).fill(0);
    for (let r = 0; r < 4; r += 1) {
        for (let col = 0; col < 5; col += 1) {
            let sum = 0;
            for (let k = 0; k < 4; k += 1) {
                sum += a[r * 5 + k] * b[k * 5 + col];
            }
            if (col === 4) {
                sum += a[r * 5 + 4];
            }
            out[r * 5 + col] = sum;
        }
    }
    return out;
}

/** Composição: o primeiro filtro da lista é aplicado primeiro. */
function compose(filters) {
    return filters.reduce((acc, filter) => multiply4x5(filter, acc), identity4x5());
}

/** Escala uniforme de RGB (brightness * exposure). */
function scaleMatrix(value) {
    return [
        value, 0, 0, 0, 0,
        0, value, 0, 0, 0,
        0, 0, value, 0, 0,
        0, 0, 0, 1, 0,
    ];
}

/** Contraste em torno do ponto médio (0.5). */
function contrastMatrix(value) {
    const offset = 0.5 * (1 - value);
    return [
        value, 0, 0, 0, offset,
        0, value, 0, 0, offset,
        0, 0, value, 0, offset,
        0, 0, 0, 1, 0,
    ];
}

/** Saturação baseada na luminância (luma de rec.709). */
function saturationMatrix(value) {
    const lr = 0.2126;
    const lg = 0.7152;
    const lb = 0.0722;
    const r = (1 - value) * lr;
    const g = (1 - value) * lg;
    const b = (1 - value) * lb;
    return [
        r + value, g, b, 0, 0,
        r, g + value, b, 0, 0,
        r, g, b + value, 0, 0,
        0, 0, 0, 1, 0,
    ];
}

function tintMatrix(type) {
    if (type === 'warm') {
        return [
            1, 0, 0, 0, 0.08,
            0, 1, 0, 0, 0,
            0, 0, 1, 0, -0.08,
            0, 0, 0, 1, 0,
        ];
    }
    if (type === 'cool') {
        return [
            1, 0, 0, 0, -0.06,
            0, 1, 0, 0, 0,
            0, 0, 1, 0, 0.09,
            0, 0, 0, 1, 0,
        ];
    }
    return identity4x5();
}

/**
 * Monta a matriz de cor combinada (20 valores) a partir dos ajustes.
 * Ordem aplicada: escala -> contraste -> saturação -> tint.
 */
export function buildColorMatrix(edits) {
    const exposure = Math.pow(2, edits.exposure ?? 0);
    const scale = (edits.brightness ?? 1) * exposure;
    return compose([
        scaleMatrix(scale),
        contrastMatrix(edits.contrast ?? 1),
        saturationMatrix(edits.saturation ?? 1),
        tintMatrix(edits.tint ?? null),
    ]);
}

/** Kernel de nitidez leve (3x3) usado no ImageFilter do Skia. */
export function buildSharpenKernel(amount) {
    const a = Math.min(Math.max(amount, 0), 1) * 0.5;
    return [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0];
}

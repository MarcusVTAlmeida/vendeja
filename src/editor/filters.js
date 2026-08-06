/**
 * Filtros e ajustes de edição de foto (100% locais).
 *
 * Todos os ajustes são NÃO destrutivos: a foto original nunca é alterada.
 * As matrizes de cor 4x5 (20 valores) são aplicadas no Skia via ColorMatrix.
 */
import { Skia } from '@shopify/react-native-skia';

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

/**
 * Shader de remoção de fundo (chroma key) executado 100% no aparelho.
 *
 * Torna transparentes os pixels cuja cor está próxima de `keyColor`
 * (detectada automaticamente nas bordas da foto). `tolerance` define a
 * distância de cor aceita e `feather` suaviza a borda do recorte.
 * A saída é pré-multiplicada para compor sem franjas sobre o fundo da arte.
 */
const CHROMA_KEY_GLSL = `
uniform shader image;
uniform vec3 keyColor;
uniform float tolerance;
uniform float feather;
vec4 main(vec2 xy) {
    vec4 c = image.eval(xy);
    float d = distance(c.rgb, keyColor);
    float a = 1.0 - smoothstep(max(tolerance - feather, 0.0), tolerance, d);
    return vec4(c.rgb * a, c.a * a);
}
`;

let chromaKeyEffectCache = null;

/** RuntimeEffect do chroma key (singleton). Pode retornar null se a compilação falhar. */
export function getChromaKeyEffect() {
    if (!chromaKeyEffectCache) {
        chromaKeyEffectCache = Skia.RuntimeEffect.Make(CHROMA_KEY_GLSL);
    }
    return chromaKeyEffectCache;
}

/**
 * Detecta a cor de fundo dominante nas bordas da foto (para o chroma key).
 * Usa a mediana das amostras para ignorar pequenas variações de iluminação.
 * Retorna { r, g, b } em 0..1, ou null se não for possível ler os pixels.
 */
export function detectBackgroundColor(image) {
    if (!image) {
        return null;
    }
    try {
        const w = image.width();
        const h = image.height();
        if (w <= 0 || h <= 0) {
            return null;
        }
        const info = { width: 1, height: 1, colorType: 'rgba8888', alphaType: 'unpremul' };
        const margin = Math.max(2, Math.round(Math.min(w, h) * 0.02));
        const points = [
            [margin, margin],
            [Math.floor(w / 2), margin],
            [w - margin - 1, margin],
            [margin, Math.floor(h / 2)],
            [w - margin - 1, Math.floor(h / 2)],
            [margin, h - margin - 1],
            [Math.floor(w / 2), h - margin - 1],
            [w - margin - 1, h - margin - 1],
        ];
        const samples = [];
        points.forEach(([x, y]) => {
            const px = image.readPixels(Math.max(0, x), Math.max(0, y), info);
            if (px && px.length >= 3) {
                samples.push([px[0] / 255, px[1] / 255, px[2] / 255]);
            }
        });
        if (samples.length === 0) {
            return null;
        }
        const median = channel => samples
            .map(s => s[channel])
            .sort((a, b) => a - b)[Math.floor(samples.length / 2)];
        return { r: median(0), g: median(1), b: median(2) };
    }
    catch (err) {
        return null;
    }
}

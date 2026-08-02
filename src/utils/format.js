/**
 * Utilitários de formatação de moeda e datas (pt-BR).
 */
/**
 * Formata um valor numérico como moeda brasileira.
 * Ex.: formatPrice(1234.5) -> "R$ 1.234,50"
 */
export function formatPrice(value) {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (num == null || Number.isNaN(num)) {
        return 'R$ 0,00';
    }
    return num.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });
}
/**
 * Converte um texto de preço digitado pelo usuário em número.
 * Aceita formatos comuns: "1234.56", "1.234,56", "R$ 1.234,56".
 * Retorna `null` se não houver valor válido.
 */
export function parsePriceToNumber(input) {
    if (!input) {
        return null;
    }
    const cleaned = String(input)
        .replace(/[R$\s]/g, '')
        .trim();
    if (!cleaned) {
        return null;
    }
    // "1.234,56" (pt-BR) -> remove pontos, troca vírgula por ponto.
    let normalized = cleaned;
    if (cleaned.includes(',')) {
        normalized = cleaned.replace(/\./g, '').replace(',', '.');
    }
    const num = Number(normalized);
    return Number.isFinite(num) && num > 0 ? num : null;
}
/** Formata uma data epoch (ms) para exibição curta em pt-BR. */
export function formatDate(epochMs) {
    const date = new Date(epochMs);
    return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

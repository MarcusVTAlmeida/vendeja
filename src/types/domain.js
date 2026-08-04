/**
 * Tipos do domínio do aplicativo VendeJá.
 * Reutilizados em todo o código para garantir tipagem forte.
 */
/** Rótulos amigáveis dos estados de conservação (exibidos na UI). */
export const CONDITION_LABELS = {
    novo: 'Novo',
    usado_bom: 'Usado - Bom Estado',
    usado_defeito: 'Usado - Com Defeitos',
};
/** Rótulos amigáveis dos status do anúncio. */
export const STATUS_LABELS = {
    rascunho: 'Rascunho',
    disponivel: 'Disponível',
    em_negociacao: 'Em negociação',
    reservado: 'Reservado',
    vendido: 'Vendido',
    arquivado: 'Arquivado',
};
/** Todas as condições válidas, para criar os seletores dinamicamente. */
export const CONDITION_OPTIONS = [
    'novo',
    'usado_bom',
    'usado_defeito',
];
/** Todas as opções de status válidas. */
export const STATUS_OPTIONS = ['rascunho', 'disponivel', 'em_negociacao', 'reservado', 'vendido', 'arquivado'];

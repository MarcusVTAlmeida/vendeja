/**
 * Definições dos templates de arte final do anúncio.
 * A arte é montada LOCALMENTE no dispositivo: a foto real do produto
 * combinada com textos. Nenhuma IA generativa de imagem é usada.
 */
/** Lista de templates exibidos no seletor da tela de arte. */
export const ART_TEMPLATES = [
    { id: 'clean', name: 'Limpo', description: 'Fundo branco, foto em destaque' },
    { id: 'vibrant', name: 'Colorido', description: 'Cabeçalho verde vibrante' },
    { id: 'bordered', name: 'Com Borda', description: 'Moldura elegante' },
];
/** Texto fixo de call-to-action exibido na arte. */
export const ART_CTA_TEXT = 'Chame no WhatsApp';

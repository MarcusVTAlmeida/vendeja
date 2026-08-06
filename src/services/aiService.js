/**
 * Serviço de IA de TEXTO via OpenRouter (API compatível com OpenAI).
 *
 * PRIVACIDADE:
 * Esta função recebe APENAS as informações textuais do produto
 * (nome, estado, tempo de uso, cidade, etc). NENHUMA imagem do produto
 * é enviada para o serviço de IA. A foto fica sempre no dispositivo
 * e é usada apenas localmente na montagem da arte do anúncio.
 *
 * SEGURANÇA:
 * A chave OPENROUTER_API_KEY vem do `.env` via react-native-dotenv e,
 * por isso, fica embutida no bundle do app. Trate-a como pública/custo
 * limitado: NÃO adicione outras chaves secretas ao `.env`, defina limites
 * de custo na conta OpenRouter e use o limite mensal por usuário
 * (aiUsageService) para evitar uso indevido.
 *
 * LIMITE DE TAMANHO:
 * O prompt enviado é truncado para caber em um teto conservador, para
 * evitar custos e abusos com textos gigantes digitados pelo usuário.
 */
import { OPENROUTER_API_KEY, OPENROUTER_MODEL, } from '@env';
import { CONDITION_LABELS } from '../types/domain';
/** Endpoint de chat completions da OpenRouter. */
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
/** Entrada mínima aceita: o nome/modelo do produto. */
const MIN_NAME_LENGTH = 2;
/** Teto de caracteres por campo enviado à IA. */
const MAX_FIELD_CHARS = 500;
/** Teto total do prompt montado. */
const MAX_PROMPT_CHARS = 3000;
/** Corta um texto no teto por campo, sem quebrar a mensagem. */
function capField(value) {
    const text = String(value ?? '').trim();
    return text.length > MAX_FIELD_CHARS ? `${text.slice(0, MAX_FIELD_CHARS)}…` : text;
}
/**
 * Converte as informações do produto em um texto legível
 * que será enviado para a IA (somente texto).
 */
function buildUserPrompt(info) {
    const conditionLabel = CONDITION_LABELS[info.condition];
    const lines = [
        `Produto: ${capField(info.name)}`,
        `Estado de conservação: ${conditionLabel}`,
        info.usageTime ? `Tempo de uso: ${capField(info.usageTime)}` : null,
        info.city ? `Cidade/Região: ${capField(info.city)}` : null,
        info.accessories ? `Acessórios inclusos: ${capField(info.accessories)}` : null,
        info.defects ? `Defeitos: ${capField(info.defects)}` : null,
        info.desiredPrice ? `Preço desejado pelo vendedor: R$ ${capField(info.desiredPrice)}` : null,
    ].filter(Boolean);
    const prompt = lines.join('\n');
    return prompt.length > MAX_PROMPT_CHARS ? `${prompt.slice(0, MAX_PROMPT_CHARS)}…` : prompt;
}
/**
 * Converte uma resposta HTTP de erro da OpenRouter em uma mensagem
 * amigável, tentando ler o motivo retornado pela API.
 */
async function buildHttpError(response) {
    const status = response.status;
    let serverMessage = '';
    try {
        const body = await response.json();
        serverMessage = body?.error?.message ?? '';
    }
    catch {
        // Corpo não-JSON: segue sem mensagem extra.
    }
    if (status === 402) {
        return 'Sua conta da OpenRouter não tem créditos. Adicione créditos em ' +
            'openrouter.ai/settings/credits ou use um modelo gratuito (:free) no .env.';
    }
    if (status === 429) {
        return 'Muitas requisições à IA. Aguarde um instante e tente novamente.';
    }
    if (status === 404 || status === 400) {
        return 'O modelo configurado no .env (OPENROUTER_MODEL) não está disponível. ' +
            'Verifique se o nome está correto e tente novamente.';
    }
    const detail = serverMessage ? ` (${serverMessage})` : '';
    return `Erro ao gerar o anúncio (HTTP ${status})${detail}. Tente novamente.`;
}
/**
 * Gera título, descrição e sugestão de preço para o anúncio.
 * Retorna um JSON estruturado com os três campos.
 *
 * @throws Error com mensagem amigável se a API falhar ou faltar a chave.
 */
export async function generateAdContent(info) {
    if (!OPENROUTER_API_KEY) {
        throw new Error('Chave da OpenRouter não configurada. Adicione OPENROUTER_API_KEY no arquivo .env.');
    }
    if (info.name.trim().length < MIN_NAME_LENGTH) {
        throw new Error('Informe o nome do produto antes de gerar o anúncio.');
    }
    const systemPrompt = [
        'Você é um redator especialista em anúncios de venda de produtos usados no Brasil.',
        'Gere um anúncio persuasivo e honesto em português brasileiro.',
        'Responda SOMENTE com um JSON válido no formato:',
        '{"title":"...", "description":"...", "priceSuggestion":"..."}',
        'Regras:',
        '- title: no máximo 60 caracteres, curto e descritivo, sem aspas ou emojis.',
        '- description: 3 a 5 frases, destacando estado, diferenciais e itens inclusos.',
        '- priceSuggestion: um valor ou faixa em reais para venda (ex: "R$ 250,00 a R$ 320,00"). Baseie-se no tipo e no estado do produto.',
        '- NUNCA invente marcas, modelos ou garantias que não foram informados.',
        '- Não mencione que você é uma IA.',
    ].join(' ');
    const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${OPENROUTER_API_KEY}`,
            // Identificação opcional do app na plataforma OpenRouter.
            'HTTP-Referer': 'https://github.com/vendeja',
            'X-Title': 'VendeJá',
        },
        body: JSON.stringify({
            model: OPENROUTER_MODEL || 'openrouter/free',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: buildUserPrompt(info) },
            ],
            temperature: 0.7,
            response_format: { type: 'json_object' },
        }),
    });
    if (!response.ok) {
        throw new Error(await buildHttpError(response));
    }
    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) {
        throw new Error('A IA retornou uma resposta vazia. Tente novamente.');
    }
    try {
        // A resposta pode vir com markdown/backticks; limpa antes de parsear.
        const clean = content
            .replace(/```json/gi, '')
            .replace(/```/g, '')
            .trim();
        const parsed = JSON.parse(clean);
        return {
            title: String(parsed.title ?? '').trim(),
            description: String(parsed.description ?? '').trim(),
            priceSuggestion: String(parsed.priceSuggestion ?? '').trim(),
        };
    }
    catch {
        throw new Error('Não foi possível interpretar a resposta da IA.');
    }
}

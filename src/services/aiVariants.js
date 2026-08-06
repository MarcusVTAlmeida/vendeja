import { OPENROUTER_API_KEY, OPENROUTER_MODEL } from '@env';
import { CONDITION_LABELS } from '../types/domain';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MIN_NAME_LENGTH = 2;
const MAX_FIELD_CHARS = 500;
const MAX_PROMPT_CHARS = 3000;

function capField(value) {
  const text = String(value ?? '').trim();
  return text.length > MAX_FIELD_CHARS ? `${text.slice(0, MAX_FIELD_CHARS)}…` : text;
}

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

async function buildHttpError(response) {
  const status = response.status;
  let serverMessage = '';
  try {
    const body = await response.json();
    serverMessage = body?.error?.message ?? '';
  } catch (e) {
    // ignore
  }
  if (status === 402) return 'Sua conta da OpenRouter não tem créditos.';
  if (status === 429) return 'Muitas requisições à IA. Aguarde e tente novamente.';
  if (status === 404 || status === 400)
    return 'O modelo configurado no .env (OPENROUTER_MODEL) não está disponível.';
  const detail = serverMessage ? ` (${serverMessage})` : '';
  return `Erro ao gerar o anúncio (HTTP ${status})${detail}.`;
}

/**
 * Gera variação por tipo. Veja aiService para regras de privacidade: NÃO enviar imagens.
 */
export async function generateAdVariant(info, variant) {
  if (!OPENROUTER_API_KEY) {
    throw new Error('Chave da OpenRouter não configurada.');
  }
  if (!info || typeof info.name !== 'string' || info.name.trim().length < MIN_NAME_LENGTH) {
    throw new Error('Informe o nome do produto antes de gerar a variação do anúncio.');
  }

  const baseRules = [
    'Você é um redator especialista em anúncios de venda de produtos usados no Brasil.',
    'Responda em português brasileiro e seja honesto. NUNCA invente marcas, modelos, acessórios ou garantias que não foram informados.',
    'Responda SOMENTE com um JSON válido no formato: {"title":"...", "description":"...", "notes":"..."}',
    'notes é um campo opcional com observações (ex: hashtags, promoção).',
  ];

  const variantPrompts = {
    short: [
      'Objetivo: versão curta e direta, ideal para WhatsApp.',
      'title: máximo 50 caracteres. description: 1 a 2 frases curtas com CTA (ex: "Chame no WhatsApp").',
    ],
    detailed: [
      'Objetivo: versão detalhada, ideal para OLX; descreva com 5 a 7 frases incluindo estado, acessórios e defeitos quando informados.',
    ],
    hashtags: [
      'Objetivo: versão otimizada para Instagram com hashtags. Inclua um título curto, descrição de 2-3 frases e um campo notes contendo 3 a 8 hashtags relevantes sem inventar marcas.',
    ],
    formal: [
      'Objetivo: versão formal, adequada para loja online. Tom profissional, 3-4 frases.',
    ],
    promotional: [
      'Objetivo: versão promocional enfatizando oferta. Use linguagem persuasiva e, se houver preço anterior no histórico, sugira "De R$ X por R$ Y" no campo notes. Caso não haja preço anterior, destaque benefício/urgência.',
    ],
    stories: [
      'Objetivo: versão curta para Stories (texto muito curto, 1 frase de destaque + CTA).',
    ],
    no_price: [
      'Objetivo: versão sem preço, ideal para negociação. NÃO MENCIONE preço nem faixas de valor em nenhum campo.',
    ],
  };

  const variantKey = variantPrompts[variant] ? variant : 'short';
  const systemPrompt = [...baseRules, ...variantPrompts[variantKey]].join(' ');

  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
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
  if (!content) throw new Error('A IA retornou uma resposta vazia.');

  try {
    const clean = content.replace(/```json/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(clean);
    return {
      title: String(parsed.title ?? '').trim(),
      description: String(parsed.description ?? '').trim(),
      notes: String(parsed.notes ?? '').trim(),
    };
  } catch (err) {
    throw new Error('Não foi possível interpretar a resposta da IA.');
  }
}

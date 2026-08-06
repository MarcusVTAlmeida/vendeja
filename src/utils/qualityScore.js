/**
 * Cálculo local e heurístico da qualidade do anúncio.
 * Retorna uma pontuação 0-100 e recomendações práticas.
 */
export function computeQualityScore(draft) {
  const photos = Array.isArray(draft.photos) ? draft.photos : [];
  const info = draft.productInfo || {};
  const recommendations = [];
  let score = 0;

  // Pesos (total 100)
  const WEIGHTS = {
    hasMainPhoto: 20,
    hasAnyPhoto: 10,
    title: 15,
    price: 10,
    condition: 10,
    description: 10,
    city: 5,
    extraPhotos: 10,
    accessories: 5,
    defects: 5,
  };

  // 1. Foto principal
  if (photos.length > 0) {
    score += WEIGHTS.hasMainPhoto;
  }
  else {
    recommendations.push('Adicione pelo menos uma foto principal.');
  }

  // 2. Pelo menos uma foto válida (redundante, mantém compatibilidade)
  // Requer pelo menos 2 fotos para contar como "fotos adicionais" e evitar dupla contagem
  if (photos.length > 1) {
    score += WEIGHTS.hasAnyPhoto;
  }

  // 3. Título preenchido (name no draft/productInfo)
  if (info.name && info.name.trim().length > 2) {
    score += WEIGHTS.title;
  }
  else {
    recommendations.push('Inclua marca e modelo no título.');
  }

  // 4. Preço informado (desiredPrice ou price)
  // Permite preço igual a 0 — verifica null/undefined explicitamente
  const priceProvided = ((info.desiredPrice != null && String(info.desiredPrice).trim() !== '') || (draft.price != null));
  if (priceProvided) {
    score += WEIGHTS.price;
  }
  else {
    recommendations.push('Informe o preço desejado.');
  }

  // 5. Estado de conservação informado
  if (info.condition) {
    score += WEIGHTS.condition;
  }
  else {
    recommendations.push('Informe o estado de conservação.');
  }

  // 6. Descrição suficiente (heurística: > 40 caracteres e > 10 palavras)
  const desc = draft.generated?.description ?? info.description ?? '';
  const descLen = (desc || '').trim().length;
  const descWords = (desc || '').trim().split(/\s+/).filter(Boolean).length;
  if (descLen >= 50 || descWords >= 10) {
    score += WEIGHTS.description;
  }
  else {
    recommendations.push('A descrição está muito curta. Adicione mais detalhes sobre o produto.');
  }

  // 7. Cidade informada
  if (info.city && info.city.trim().length > 2) {
    score += WEIGHTS.city;
  }
  else {
    recommendations.push('Informe a cidade/região do produto.');
  }

  // 8. Fotos adicionais quando necessário (heurística: eletrônicos pedem mais ângulos)
  const nameLower = (info.name || '').toLowerCase();
  const isElectronics = /iphone|samsung|xiaomi|motorola|celular|notebook|laptop|macbook|tablet|ps4|ps5|playstation|xbox/.test(nameLower);
  const isClothing = /camisa|calça|jaqueta|vestido|blusa|sapato|tênis|tenis|terno/.test(nameLower);
  const isFurniture = /mesa|cadeira|sofa|sofá|armário|guarda-roupa|cama|rack/.test(nameLower);

  const minPhotosNeeded = isElectronics ? 4 : isClothing ? 3 : isFurniture ? 4 : 2;
  if (photos.length >= minPhotosNeeded) {
    score += WEIGHTS.extraPhotos;
  }
  else {
    recommendations.push(`Considere adicionar mais fotos (${minPhotosNeeded} recomendado${minPhotosNeeded > 1 ? 's' : ''}).`);
  }

  // 9. Acessórios informados
  if (info.accessories && info.accessories.trim().length > 2) {
    score += WEIGHTS.accessories;
  }
  else {
    if (isElectronics) {
      recommendations.push('Descreva os acessórios incluídos (carregador, cabo, capa).');
    }
  }

  // 10. Defeitos informados quando aplicável (se condição indica defeito)
  if (info.condition === 'usado_defeito') {
    if (info.defects && info.defects.trim().length > 2) {
      score += WEIGHTS.defects;
    }
    else {
      recommendations.push('Informe os defeitos visíveis com clareza.');
    }
  }
  else {
    // se não for usado_defeito, ainda pode ganhar parcial se houver texto vazio (não penaliza tanto)
    score += WEIGHTS.defects * 0.5;
  }

  // Ajustes finais: garante 0-100
  score = Math.round(Math.max(0, Math.min(100, score)));

  // Adiciona recomendações sobre fotos individuais (técnicas) com heurísticas simples.
  const photoIssues = [];
  photos.forEach((p, idx) => {
    const issues = [];
    try {
      const w = Number(p.width || 0);
      const h = Number(p.height || 0);
      if (w > 0 && h > 0) {
        if (Math.min(w, h) < 800) {
          const msg = `Foto #${idx + 1} parece pequena (resolução baixa).`;
          recommendations.push(msg);
          issues.push(msg);
        }
        // proteção extra e limites mais permissivos para evitar falsos positivos
        if (h > 0) {
          const ratio = w / h;
          if (ratio < 0.5 || ratio > 2.0) {
            const msg = `Foto #${idx + 1} tem orientação incomum. Verifique enquadramento.`;
            recommendations.push(msg);
            issues.push(msg);
          }
        }
      }
      if (typeof p.base64 === 'string' && p.base64.length < 40000) {
        const msg = `Foto #${idx + 1} pode estar muito comprimida (baixa qualidade).`;
        recommendations.push(msg);
        issues.push(msg);
      }
    }
    catch (err) {
      // ignore heurística se falhar
    }
    photoIssues.push(issues);
  });

  // Remove recomendações duplicadas e limita número de mensagens exibidas
  const uniqueRecs = Array.from(new Set(recommendations)).slice(0, 8);

  // Category detection helper (reuse earlier heuristics)
  let category = 'generic';
  if (isElectronics) category = 'electronics';
else if (isClothing) category = 'clothing';
else if (isFurniture) category = 'furniture';

return { score, recommendations: uniqueRecs, photoIssues, category };
}

/**
 * Retorna uma lista de orientações específicas por categoria.
 */
export function getPhotoGuideForCategory(category) {
  if (category === 'electronics') {
    return [
      'Frente',
      'Traseira',
      'Laterais',
      'Tela ligada',
      'Acessórios',
      'Defeitos',
    ];
  }
  if (category === 'clothing') {
    return [
      'Frente',
      'Costas',
      'Etiqueta',
      'Tamanho (com régua se possível)',
      'Detalhes',
      'Defeitos',
    ];
  }
  if (category === 'furniture') {
    return [
      'Visão frontal',
      'Laterais',
      'Parte interna',
      'Medidas (use fita métrica)',
      'Marcas de uso',
    ];
  }
  return ['Frente', 'Detalhes', 'Acessórios', 'Defeitos'];
}


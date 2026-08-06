/**
 * Testes do modelo do editor de design (model.js).
 * @format
 */

import {
  createElement,
  resolveElementText,
} from '../src/design/model';
import { templateById } from '../src/design/templates';

const data = {
  title: 'iPhone 13',
  price: 'R$\u00A01.234,56',
  location: 'São Paulo - SP',
  condition: 'Seminovo',
  cta: 'Chame no WhatsApp',
  watermark: '@VendeJá',
};

describe('resolveElementText', () => {
  it('usa o texto digitado no CTA em vez do texto fixo dos dados', () => {
    const element = { text: 'Me chame!' };
    expect(resolveElementText('cta', data, element)).toBe('Me chame!');
  });

  it('deixa o CTA vazio quando o usuário apaga o texto', () => {
    const element = { text: '' };
    expect(resolveElementText('cta', data, element)).toBe('');
  });

  it('usa o texto padrão do CTA quando o elemento não tem texto próprio', () => {
    const element = {};
    expect(resolveElementText('cta', data, element)).toBe('Chame no WhatsApp');
  });

  it('mantém os papéis ligados vindo dos dados do anúncio', () => {
    expect(resolveElementText('title', data, { text: 'outro' })).toBe('iPhone 13');
    expect(resolveElementText('price', data, { text: 'R$ 1,00' })).toBe('R$\u00A01.234,56');
  });
});

describe('createElement', () => {
  it('inicializa o texto do CTA com a chamada padrão dos dados', () => {
    const element = createElement(templateById('minimal'), 'cta', {}, data);
    expect(element.text).toBe('Chame no WhatsApp');
  });

  it('cria um texto livre vazio', () => {
    const element = createElement(templateById('minimal'), 'custom', {}, data);
    expect(element.text).toBe('');
  });
});

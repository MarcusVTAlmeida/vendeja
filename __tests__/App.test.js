/**
 * Testes dos utilitários de formatação (pt-BR).
 * @format
 */

import {
  formatDate,
  formatPrice,
  parsePriceToNumber,
} from '../src/utils/format';

describe('formatPrice', () => {
  it('formata números como moeda brasileira', () => {
    // O locale pt-BR usa espaço não separável (U+00A0) após o "R$".
    expect(formatPrice(1234.5)).toBe(`R$\u00A01.234,50`);
    expect(formatPrice(10)).toBe(`R$\u00A010,00`);
  });

  it('trata valores nulos e inválidos', () => {
    expect(formatPrice(null)).toBe('R$ 0,00');
    expect(formatPrice(undefined)).toBe('R$ 0,00');
    expect(formatPrice('abc')).toBe('R$ 0,00');
  });
});

describe('parsePriceToNumber', () => {
  it('converte formatos comuns de preço', () => {
    expect(parsePriceToNumber('1234.56')).toBe(1234.56);
    expect(parsePriceToNumber('1.234,56')).toBe(1234.56);
    expect(parsePriceToNumber('R$ 1.234,56')).toBe(1234.56);
    expect(parsePriceToNumber('3500')).toBe(3500);
  });

  it('retorna null para entradas vazias/inválidas', () => {
    expect(parsePriceToNumber('')).toBeNull();
    expect(parsePriceToNumber(null)).toBeNull();
    expect(parsePriceToNumber(undefined)).toBeNull();
    expect(parsePriceToNumber('abc')).toBeNull();
  });
});

describe('formatDate', () => {
  it('formata epoch ms como data dd/mm/aaaa', () => {
    // Data criada em horário LOCAL (meio-dia) para evitar deslocamento de fuso.
    const epoch = new Date(2026, 2, 1, 12).getTime();
    expect(formatDate(epoch)).toMatch(/01\/03\/2026/);
  });
});

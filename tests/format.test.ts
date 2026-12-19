import { describe, expect, it } from 'vitest';
import { compact, parsePopulation, percentage } from '../src/engine/format';

describe('number display', () => {
  it('scales Chinese values at 万 and 亿 using three significant digits', () => {
    expect(compact(999, 'zh')).toBe('999');
    expect(compact(12345, 'zh')).toBe('1.23 万');
    expect(compact(987654321, 'zh')).toBe('9.88 亿');
    expect(compact(-125600, 'zh')).toBe('-12.6 万');
    expect(compact(1625080, 'en')).toBe('1.63M');
    expect(percentage(0.23456, 'zh')).toBe('23.5%');
  });
  it('parses local shorthand and rejects invalid populations', () => {
    expect(parsePopulation(' １．２５ 万 ')).toBe(12500);
    expect(parsePopulation('1.4亿')).toBe(140000000);
    expect(parsePopulation('2,500')).toBe(2500);
    expect(parsePopulation('2m')).toBe(2000000);
    expect(parsePopulation('1e4')).toBeUndefined();
    expect(parsePopulation('0')).toBeUndefined();
    expect(parsePopulation('9999亿')).toBeUndefined();
  });
});


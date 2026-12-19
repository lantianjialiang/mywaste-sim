import { expect, test } from 'vitest';
import config from '../vite.config';

test('build resolves assets relative to the static host path', () => {
  expect(config.base).toBe('./');
});

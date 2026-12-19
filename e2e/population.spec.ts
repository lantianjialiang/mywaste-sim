import { expect, test } from '@playwright/test';
import { dataset } from '../src/data/dataset';
import { newScenario } from '../src/data/scenario';
import { simulate } from '../src/engine';
import { adjustAge } from '../src/engine/population';

test('Shanghai age slider updates the generation exactly as the engine does', async ({ page }) => {
  await page.goto('/');
  const total = page.getByTestId('day-total');
  const previous = Number(await total.getAttribute('data-value'));
  const slider = page.locator('#age-child');
  await slider.press('End');
  const next = Number(await total.getAttribute('data-value'));
  const scenario = newScenario('shanghai', 'e2e', 'Test', new Date().toISOString());
  scenario.overrides.ageShares = adjustAge(dataset.shanghai.ageShares.value, 'child', 1);
  expect(next).not.toBe(previous);
  expect(next).toBeCloseTo(simulate(scenario, dataset).generation.day, 8);
  await page.getByRole('textbox', { name: '人口规模' }).fill('100万');
  await expect(total).toHaveAttribute('data-value', String(simulate({ ...scenario, overrides: { ...scenario.overrides, population: 1_000_000 } }, dataset).generation.day));
});


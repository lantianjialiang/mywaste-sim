export const sizes = {
  print: { name: '2:3', width: 1200, height: 1800, multiplier: 2 },
  story: { name: '9:16', width: 1080, height: 1920, multiplier: 1 },
} as const;
export type PosterSize = keyof typeof sizes;
export const layout = {
  width: 1200, height: 1800, margin: 48, body: 1104,
  head: 0, hero: 200, periods: 520, ages: 760, composition: 1000, flows: 1250, energy: 1500, footer: 1690,
} as const;


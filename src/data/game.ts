import { point } from './sources';

const rule = { source: 'WasteSim · PRD §9.1 scoring design', year: 2026, confidence: 'assumption' as const };
export const scoring = {
  diversion: point(0.30, 'score weight', rule),
  controlled: point(0.25, 'score weight', rule),
  carbon: point(0.25, 'score weight', rule),
  energy: point(0.20, 'score weight', rule),
};
export const challenges = {
  shanghai: { region: 'shanghai', landfill: point(0, 'fraction of waste generated', rule), energy: point(0, 'kWh/day net', rule) },
  collection: { region: 'lagos', coverage: point(0.90, 'fraction of waste collected', rule), burning: point(0, 'fraction of waste generated', rule) },
  carbon: { region: 'china', reduction: point(0.20, 'fraction of baseline emissions', rule) },
};
export const challengeStartLandfill = point(0.12, 'fraction of collected waste', rule);
export const challengeKeys = ['shanghai', 'collection', 'carbon'] as const;
export type Challenge = typeof challengeKeys[number];


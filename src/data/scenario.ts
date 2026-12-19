import { z } from 'zod';
import { ageFactorsSchema, ageSharesSchema, compositionSchema, fraction, scalar, scenarioIdentity, schemaVersion, treatmentMixSchema, uncertaintyCases } from './schema';
import { controls } from './constants';
import { techDefaults, techKeys, type TechKey } from './techDefaults';

export const techOverrideSchema = z.object(Object.fromEntries(techKeys.map(key => {
  const [min, max] = techDefaults[key].range!;
  return [key, scalar.min(min).max(max).optional()];
})) as Record<TechKey, z.ZodOptional<z.ZodNumber>>).strict();

export const overridesSchema = z.object({
  population: scalar.positive().max(controls.populationMax).optional(),
  ageShares: ageSharesSchema.optional(),
  ageFactors: ageFactorsSchema.refine(factors => Object.values(factors).every(x => x >= controls.minAgeFactor && x <= controls.maxAgeFactor)).optional(),
  wastePerCapita: scalar.min(controls.wastePerCapita.min).max(controls.wastePerCapita.max).optional(),
  wastePerCapitaScale: scalar.positive().max(controls.wastePerCapita.max / controls.wastePerCapita.min).optional(),
  composition: compositionSchema.optional(),
  treatmentMix: treatmentMixSchema.optional(),
  collectionCoverage: fraction.optional(),
  tech: techOverrideSchema.optional(),
  ageDefinition: z.enum(['un', 'china60']).optional(),
  gwpVersion: z.enum(['ar5', 'ar6']).optional(),
}).strict();

export const scenarioSchema = z.object({
  ...scenarioIdentity,
  schemaVersion: z.literal(schemaVersion),
  uncertaintyCase: z.enum(uncertaintyCases),
  horizonYear: z.number().int().min(controls.forecastStart).max(controls.forecastEnd).optional(),
  overrides: overridesSchema,
  customCity: z.object({ referenceId: z.string().min(1), name: z.string().trim().min(1).max(120) }).strict().optional(),
}).strict();

export type Scenario = z.infer<typeof scenarioSchema>;
export type Overrides = Scenario['overrides'];
export type UncertaintyCase = Scenario['uncertaintyCase'];
export type TechValues = Record<TechKey, number>;

export function newScenario(regionId: string, id: string, name: string, date: string): Scenario {
  return { id, regionId, name, schemaVersion, createdAt: date, updatedAt: date, uncertaintyCase: 'base', overrides: {} };
}


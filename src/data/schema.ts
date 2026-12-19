import { z } from 'zod';

export const ages = ['child', 'adult', 'elder'] as const;
export const categories = ['food', 'garden', 'paper', 'plastic', 'glass', 'metal', 'textile', 'wood', 'rubberLeather', 'nappies', 'other'] as const;
export const pathways = ['recycling', 'biological', 'incineration', 'sanitaryLandfill', 'controlledDump', 'openDump', 'openBurning'] as const;
export const levels = ['city', 'country', 'china', 'world', 'segment'] as const;
export const uncertaintyCases = ['low', 'base', 'high'] as const;
export const shareTolerance = 1e-9;
export const schemaVersion = 2;

export type AgeGroup = typeof ages[number];
export type Category = typeof categories[number];
export type Pathway = typeof pathways[number];
export type AgeShares = Record<AgeGroup, number>;
export type Composition = Record<Category, number>;
export type TreatmentMix = Record<Pathway, number>;

export const scalar = z.number().finite().nonnegative();
export const fraction = scalar.max(1);
const year = z.number().int().min(1900).max(2100);
export const confidenceSchema = z.enum(['official', 'peer_reviewed', 'derived', 'assumption']);
export type Confidence = z.infer<typeof confidenceSchema>;

function keyed<K extends string, S extends z.ZodTypeAny>(keys: readonly K[], schema: S) {
  return z.object(Object.fromEntries(keys.map(key => [key, schema])) as Record<K, S>).strict();
}

function shares<K extends string>(keys: readonly K[]) {
  return keyed(keys, fraction).refine(
    value => Math.abs(Object.values<number>(value).reduce((a, b) => a + b, 0) - 1) <= shareTolerance,
    'Shares must sum to 1',
  ) as unknown as z.ZodType<Record<K, number>>;
}

export const ageSharesSchema = shares(ages);
export const compositionSchema = shares(categories);
export const treatmentMixSchema = shares(pathways);
export const ageFactorsSchema = keyed(ages, scalar.positive());

const metadata = z.object({
  unit: z.string().trim().min(1),
  year,
  source: z.string().trim().min(1),
  url: z.string().url().optional(),
  confidence: confidenceSchema,
  verifiedAt: z.string().date().nullable(),
  range: z.tuple([z.number().finite(), z.number().finite()]).optional(),
  note: z.string().optional(),
});
export type DataPoint<T = number> = z.infer<typeof metadata> & { value: T };

export function dataPoint<S extends z.ZodTypeAny>(value: S) {
  return metadata.extend({ value }).strict().superRefine((point, ctx) => {
    if ((point.verifiedAt === null) !== (point.confidence === 'assumption')) {
      ctx.addIssue({ code: 'custom', message: 'Unverified points must be labelled as assumptions', path: ['verifiedAt'] });
    }
    if (point.range && (typeof point.value !== 'number' || point.range[0] > point.value || point.range[1] < point.value)) {
      ctx.addIssue({ code: 'custom', message: 'Range must contain the scalar base value', path: ['range'] });
    }
  });
}

export const numberPoint = dataPoint(scalar);
const positivePoint = dataPoint(scalar.positive());
const fractionPoint = dataPoint(fraction);
export const regionSchema = z.object({
  id: z.string().min(1),
  name: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  level: z.enum(levels),
  countryId: z.string().optional(),
  incomeId: z.string().optional(),
  population: positivePoint,
  ageShares: dataPoint(ageSharesSchema),
  ageShares60: dataPoint(ageSharesSchema).optional(),
  wastePerCapita: positivePoint,
  composition: dataPoint(compositionSchema),
  collectionCoverage: fractionPoint,
  treatmentMix: dataPoint(treatmentMixSchema),
  householdElectricity: positivePoint.optional(),
  wasteAnchor: numberPoint.optional(),
  collectionAnchor: numberPoint.optional(),
  segments: z.array(z.string()).min(1).optional(),
  projections: z.record(z.string().regex(/^\d{4}$/), positivePoint).optional(),
}).strict();

export type RegionProfile = z.infer<typeof regionSchema>;

export const scenarioIdentity = {
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(120),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  regionId: z.string().min(1),
};


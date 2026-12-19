import { z } from 'zod';
import { scenarioSchema } from '../../data/scenario';
import { schemaVersion } from '../../data/schema';

const legacy = z.object({
  app: z.literal('wastesim'), schemaVersion: z.literal(1), exportedAt: z.string().datetime(),
  scenarios: z.array(scenarioSchema.extend({ schemaVersion: z.literal(1) })),
  settings: z.object({ language: z.enum(['zh', 'en']).default('zh'), currentId: z.string().optional() }).default({ language: 'zh' }),
});

export function migrateTo2(input: unknown) {
  const file = legacy.parse(input);
  return { ...file, schemaVersion, scenarios: file.scenarios.map(scenario => ({
    ...scenario, schemaVersion,
  })) };
}


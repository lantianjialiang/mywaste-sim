import { components, organics, recyclables } from '../data/components';
import type { TechValues } from '../data/scenario';
import { categories, pathways, type Category, type Composition, type TreatmentMix } from '../data/schema';
import { record, sum } from './math';

function allocation(available: Composition, keys: readonly Category[], requested: number) {
  const maximum = sum(keys.map(key => available[key]));
  const rate = maximum > 0 ? Math.min(1, requested / maximum) : 0;
  return record(categories, key => keys.includes(key) ? available[key] * rate : 0);
}

export function treatmentFlows(generated: number, composition: Composition, coverage: number, mix: TreatmentMix, tech: TechValues) {
  const collected = generated * coverage;
  const uncollected = generated - collected;
  const primary = record(pathways, key => collected * mix[key]);
  const available = record(categories, key => collected * composition[key]);
  const recycledFeed = allocation(available, recyclables, primary.recycling);
  const bioFeed = allocation(available, organics, primary.biological);
  const residual = record(categories, key => Math.max(0, available[key] - recycledFeed[key] - bioFeed[key]));
  const residualTotal = sum(Object.values(residual));
  const rejected = record(categories, key => recycledFeed[key] * components[key].sortReject.value);
  const accepted = record(categories, key => recycledFeed[key] - rejected[key]);
  const rejectedMass = sum(Object.values(rejected));

  const nonSeparated = collected - primary.recycling - primary.biological;
  const remainingShare = record(categories, key => residualTotal ? residual[key] / residualTotal : 0);
  // Invalid mixes still show their proposed primary chart. Actual feed is capped by material availability.
  const primaryFeeds = record(pathways, key => record(categories, material =>
    key === 'recycling' ? recycledFeed[material] : key === 'biological' ? bioFeed[material]
      : nonSeparated > 0 ? residual[material] * primary[key] / nonSeparated : 0,
  ));
  const uncollectedBurn = uncollected * tech.uncollectedBurn;
  const uncollectedDump = uncollected - uncollectedBurn;
  const feed = {
    ...primaryFeeds,
    incineration: record(categories, key => primaryFeeds.incineration[key] + rejected[key] * tech.residueToIncineration),
    sanitaryLandfill: record(categories, key => primaryFeeds.sanitaryLandfill[key] + rejected[key] * (1 - tech.residueToIncineration)),
    openBurning: record(categories, key => primaryFeeds.openBurning[key] + uncollectedBurn * composition[key]),
    openDump: record(categories, key => primaryFeeds.openDump[key] + uncollectedDump * composition[key]),
  };
  const feedMass = record(pathways, key => sum(Object.values(feed[key])));
  const bottomAsh = feedMass.incineration * tech.bottomAsh;
  const flyAsh = feedMass.incineration * tech.flyAsh;
  return {
    collected, uncollected, uncollectedBurn, uncollectedDump, primary, feed, feedMass, remainingShare,
    accepted, rejectedMass, rejectedToIncineration: rejectedMass * tech.residueToIncineration,
    rejectedToLandfill: rejectedMass * (1 - tech.residueToIncineration), bottomAsh, flyAsh,
    reusedBottomAsh: bottomAsh * tech.bottomAshReuse,
    landfilledBottomAsh: bottomAsh * (1 - tech.bottomAshReuse),
    massBalance: sum(Object.values(feedMass)) - rejectedMass,
  };
}
export type Flows = ReturnType<typeof treatmentFlows>;


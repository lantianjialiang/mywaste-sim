import { components } from '../data/components';
import { units } from '../data/constants';
import type { TechValues } from '../data/scenario';
import { categories, type Composition } from '../data/schema';
import { sum } from './math';
import type { Flows } from './treatment';

export function methaneGenerated(wetTonnes: Composition, mcf: number, tech: TechValues) {
  return sum(categories.map(key => wetTonnes[key] * components[key].doc.value)) * tech.docf * mcf * tech.landfillMethaneShare * units.methaneToCarbon;
}
export function methanePower(tonnes: number, efficiency: number, tech: TechValues) {
  return tonnes * units.kilogramsPerTonne / tech.methaneDensity * tech.methaneLhv * efficiency;
}
export function biogasPower(wetTonnes: number, tech: TechValues) {
  return wetTonnes * tech.digestionYield * tech.digestionMethane * tech.methaneLhv * tech.digestionEfficiency;
}
export function wtePower(feed: Composition, tech: TechValues) {
  const tonnes = sum(Object.values(feed));
  const thermalInput = sum(categories.map(key => feed[key] * components[key].lhv.value));
  const lhv = tonnes ? thermalInput / tonnes : 0;
  const gross = thermalInput * units.kilogramsPerTonne / units.mjPerKWh * tech.wteEfficiency;
  const selfUse = gross * tech.wteSelfUse;
  const exported = gross - selfUse;
  return { lhv, gross, selfUse, exported, perTonne: tonnes ? exported / tonnes : 0 };
}

export function energy(flows: Flows, tech: TechValues) {
  const totalOf = <T extends Record<string, number>>(value: T) => ({ ...value, total: sum(Object.values(value)) });
  const landfillFeed = flows.feedMass.sanitaryLandfill + flows.feedMass.controlledDump + flows.landfilledBottomAsh;
  const digested = flows.feedMass.biological * tech.digestionShare;
  const composted = flows.feedMass.biological - digested;
  const diesel = flows.collected * tech.dieselLiters;
  const methaneCaptured = methaneGenerated(flows.feed.sanitaryLandfill, tech.sanitaryMcf, tech) * tech.gasCapture;
  const wte = wtePower(flows.feed.incineration, tech);
  const consumedKWh = totalOf({
    collection: diesel * tech.dieselLhv / units.mjPerKWh,
    recycling: flows.feedMass.recycling * tech.sortingKWh,
    biological: composted * tech.compostKWh + digested * tech.digestionKWh,
    incineration: flows.feedMass.incineration * tech.incinerationImportedKWh,
    landfill: landfillFeed * tech.landfillKWh,
  });
  const recoveredKWh = totalOf({
    incineration: wte.exported,
    biogas: biogasPower(digested, tech),
    landfillGas: methanePower(methaneCaptured, tech.lfgEfficiency, tech),
  });
  return {
    consumedKWh, recoveredKWh, wte, diesel, digested, composted, methaneCaptured,
    netKWh: recoveredKWh.total - consumedKWh.total,
    avoidedKWh: sum(categories.map(key => flows.accepted[key] * (components[key].avoidedEnergy?.value ?? 0))) * units.kilogramsPerTonne / units.mjPerKWh,
  };
}
export type Energy = ReturnType<typeof energy>;


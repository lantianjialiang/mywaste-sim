import { components } from '../data/components';
import { gwp, units } from '../data/constants';
import type { TechValues } from '../data/scenario';
import { categories, type Composition } from '../data/schema';
import { methaneGenerated, type Energy } from './energy';
import { sum } from './math';
import type { Flows } from './treatment';

function combustion(feed: Composition, oxidation: number) {
  const carbonTotal = sum(categories.map(key => feed[key] * components[key].carbon.value));
  const fossil = sum(categories.map(key => feed[key] * components[key].carbon.value * components[key].fossil.value));
  return { fossil: fossil * units.co2ToCarbon * oxidation, biogenic: (carbonTotal - fossil) * units.co2ToCarbon * oxidation };
}

export function carbon(flows: Flows, energy: Energy, tech: TechValues, version: keyof typeof gwp) {
  const multipliers = gwp[version];
  const methane = multipliers.biogenicMethane.value;
  const nitrous = multipliers.nitrousOxide.value;
  const sanitary = methaneGenerated(flows.feed.sanitaryLandfill, tech.sanitaryMcf, tech);
  const uncontrolled = methaneGenerated(flows.feed.controlledDump, tech.controlledMcf, tech);
  const dumped = methaneGenerated(flows.feed.openDump, tech.dumpMcf, tech);
  const emitted = (sanitary - energy.methaneCaptured) * (1 - tech.sanitaryOxidation) + uncontrolled + dumped;
  const open = combustion(flows.feed.openBurning, tech.openBurnOxidation);
  const incineration = combustion(flows.feed.incineration, 1);
  const dryBurned = sum(categories.map(key => flows.feed.openBurning[key] * components[key].dryMatter.value));
  const items = {
    collection: energy.diesel * tech.dieselCo2 / units.kilogramsPerTonne,
    incineration: incineration.fossil,
    landfill: emitted * methane,
    openBurning: open.fossil + (flows.feedMass.openBurning * tech.openBurnMethane * methane + dryBurned * tech.openBurnN2o * nitrous) / units.kilogramsPerTonne,
    biological: (energy.composted * (tech.compostMethane * methane + tech.compostN2o * nitrous) + energy.digested * tech.digestionMethaneEscape * methane) / units.kilogramsPerTonne,
  };
  return {
    tCO2e: { ...items, total: sum(Object.values(items)) },
    biogenicCO2: open.biogenic + incineration.biogenic, methaneEmitted: emitted, gwpVersion: version,
    avoidedByRecycling: sum(categories.map(key => flows.accepted[key] * (components[key].avoidedCarbon?.value ?? 0))),
  };
}


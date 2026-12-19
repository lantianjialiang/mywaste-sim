import { units } from '../data/constants';
import { challenges, scoring, type Challenge } from '../data/game';
import { shareTolerance } from '../data/schema';
import type { SimResult } from './index';
import { fraction } from './math';
import { canExport } from './validate';

export function score(current: SimResult, baseline: SimResult) {
  const total = current.generation.day;
  const diversion = fraction((current.treatmentFeed.recycling - current.residues.sortRejects + current.treatmentFeed.biological) / total);
  const unmanaged = current.treatmentFeed.controlledDump + current.treatmentFeed.openDump + current.treatmentFeed.openBurning;
  const controlled = fraction(1 - unmanaged / total);
  const baselineEmissions = baseline.carbon.tCO2e.total;
  const reduction = baselineEmissions > 0 ? (baselineEmissions - current.carbon.tCO2e.total) / baselineEmissions : 0;
  const power = current.energy.recoveredKWh.total;
  const energy = power > 0 ? fraction(current.energy.netKWh / power) : 0;
  return {
    points: units.percent * (scoring.diversion.value * diversion + scoring.controlled.value * controlled
      + scoring.carbon.value * fraction(reduction) + scoring.energy.value * energy),
    diversion, controlled, reduction, energy,
  };
}

export function reached(id: Challenge, current: SimResult, baseline: SimResult) {
  if (!canExport(current.warnings)) return false;
  const mass = current.generation.day;
  if (id === 'shanghai') return (current.treatment.sanitaryLandfill + current.treatment.controlledDump) / mass <= challenges.shanghai.landfill.value + shareTolerance
    && current.energy.netKWh >= challenges.shanghai.energy.value;
  if (id === 'collection') return current.collected.day / mass >= challenges.collection.coverage.value - shareTolerance
    && current.treatmentFeed.openBurning / mass <= challenges.collection.burning.value + shareTolerance;
  return Math.abs(current.population.total / baseline.population.total - 1) <= shareTolerance
    && score(current, baseline).reduction >= challenges.carbon.reduction.value - shareTolerance;
}


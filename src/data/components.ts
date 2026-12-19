import { categories, type Category, type DataPoint } from './schema';
import { units } from './constants';
import { assumption, ipccChapter, point, warm } from './sources';

const ipcc = { source: 'IPCC 2006 Vol. 5 Ch. 2 Table 2.4', year: 2006, url: ipccChapter('2_Ch2_Waste_Data'), confidence: 'official' } as const;
const recycling = { source: 'US EPA WARM v16 Exhibits 2-2 and 7-7', year: 2023, url: warm, confidence: 'derived' } as const;
const lhvSource = 'WasteSim · 湿基热值工作假设（参考天津 MSW LCA 与朝阳组分研究，见 DATA_AUDIT.md）';

export const recyclables = ['paper', 'plastic', 'glass', 'metal', 'textile'] as const;
export const organics = ['food', 'garden'] as const;

type Properties = {
  lhv: DataPoint; doc: DataPoint; carbon: DataPoint; fossil: DataPoint; dryMatter: DataPoint;
  sortReject: DataPoint; avoidedEnergy?: DataPoint; avoidedCarbon?: DataPoint;
};

// DOC as collected, dry matter fraction, carbon fraction of dry matter, fossil fraction, assumed wet LHV.
const materialInputs: Record<Category, [number, number, number, number, number, number]> = {
  food: [0.15, 0.40, 0.38, 0, 3.5, 0],
  garden: [0.20, 0.40, 0.49, 0, 5, 0],
  paper: [0.40, 0.90, 0.46, 0.01, 13, 0.15],
  plastic: [0, 1, 0.75, 1, 27, 0.25],
  glass: [0, 1, 0, 0, 0, 0.10],
  metal: [0, 1, 0, 0, 0, 0.10],
  textile: [0.24, 0.80, 0.50, 0.20, 15, 0.20],
  wood: [0.43, 0.85, 0.50, 0, 11, 0],
  rubberLeather: [0, 0.84, 0.67, 0.20, 18, 0],
  nappies: [0.24, 0.40, 0.70, 0.10, 6, 0],
  other: [0, 1, 0, 0, 2, 0],
};
// WARM factors describe avoided virgin inputs, including transport and life-cycle effects.
export const warmFactors = {
  aluminum: { energy: 152.76, carbon: 9.13 },
  steel: { energy: 19.97, carbon: 1.82 },
  paper: { energy: 20.56, carbon: 3.55 },
  pet: { energy: 28.59, carbon: 1.04 },
  hdpe: { energy: 44.78, carbon: 0.79 },
  glass: { energy: 2.13, carbon: 0.28 },
};
const representative = { paper: warmFactors.paper, plastic: warmFactors.pet, metal: warmFactors.steel, glass: warmFactors.glass };
export const components = Object.fromEntries(categories.map(key => {
  const [doc, dryShare, dryCarbon, fossil, lhv, reject] = materialInputs[key];
  const factor = representative[key as keyof typeof representative];
  const note = key === 'rubberLeather' ? 'IPCC footnote 5 excludes hardly degradable carbon from first-order decay.' : undefined;
  const skipped = key === 'other' || key === 'metal' || key === 'glass';
  const carbon = skipped
    ? assumption(0, 't C/t wet waste', [0, 0], 'No quantified combustible carbon for this class.')
    : point(dryShare * dryCarbon, 't C/t wet waste', { ...ipcc, confidence: 'derived' });
  const result: Properties = {
    dryMatter: skipped ? assumption(dryShare, 't dry/t wet', [dryShare, dryShare], 'Inert proxy for unclassified materials.') : point(dryShare, 't dry/t wet', ipcc),
    doc: point(doc, 't DOC/t wet waste', { ...ipcc, note }),
    lhv: assumption(lhv, 'MJ/kg wet', [lhv * 0.75, lhv * 1.25], 'Illustrative as-collected material LHV.', lhvSource),
    carbon,
    fossil: skipped ? assumption(0, 'fraction', [0, 0], 'No quantified combustible carbon for this class.') : point(fossil, 'fraction', ipcc),
    sortReject: assumption(reject, 'fraction', reject ? [0.10, 0.25] : [0, 0], 'Material sorting loss, sensitivity input.'),
    ...(factor ? {
      avoidedEnergy: point(factor.energy * units.mjPerMillionBtu / units.kilogramsPerShortTon, 'MJ/kg recovered material', recycling),
      avoidedCarbon: point(factor.carbon * units.kilogramsPerTonne / units.kilogramsPerShortTon, 't CO₂e/t recovered material', recycling),
    } : {}),
  };
  return [key, result];
})) as Record<Category, Properties>;


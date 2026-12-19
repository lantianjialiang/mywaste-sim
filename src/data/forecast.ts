import { assumption } from './sources';

const source = 'WasteSim · sensitivity assumptions informed by World Bank What a Waste 2.0 Fig. 2.3';
export const growth = {
  LIC: { income: assumption(0.03, 'annual real income growth', [0.01, 0.05], 'Illustrative annual growth by income group.', source),
    elasticity: assumption(0.65, 'waste–income elasticity', [0.4, 0.9], 'Sensitivity scenario; the World Bank model uses a nonlinear regression.', source) },
  LMC: { income: assumption(0.027, 'annual real income growth', [0.01, 0.045], 'Illustrative annual growth by income group.', source),
    elasticity: assumption(0.55, 'waste–income elasticity', [0.35, 0.75], 'Sensitivity scenario; no comparable projected income series incorporated.', source) },
  UMC: { income: assumption(0.022, 'annual real income growth', [0.005, 0.04], 'Illustrative annual growth by income group.', source),
    elasticity: assumption(0.45, 'waste–income elasticity', [0.25, 0.65], 'Sensitivity scenario; no comparable projected income series incorporated.', source) },
  HIC: { income: assumption(0.015, 'annual real income growth', [0.003, 0.03], 'Illustrative annual growth by income group.', source),
    elasticity: assumption(0.30, 'waste–income elasticity', [0.1, 0.5], 'Sensitivity scenario; growth effect falls with income group.', source) },
};


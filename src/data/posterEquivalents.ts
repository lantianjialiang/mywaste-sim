import { point } from './sources';

const fengrun = {
  source: '唐山市丰润生活垃圾焚烧发电技改项目环评，工程概况',
  year: 2022,
  url: 'https://znjjhj.com/ueditor/php/upload/file/20220824/1661337367442773.pdf#page=148',
  confidence: 'derived',
} as const;

export const posterReferences = {
  burgerGrams: point(105, 'g / hamburger', {
    source: 'McDonald’s France · Guide Offres 2024, Hamburger',
    year: 2024,
    url: 'https://eu-assets.contentstack.com/v3/assets/blt5004e64d3579c43f/blt0ac3dcc958094077/67c7266bd21651e550ce41d3/Guide_Offre_McDo_2024_Complet-Accessible-072024_%281%29.pdf#page=29',
    confidence: 'derived',
    note: 'Weight of one reference burger. Used only as a wet-mass comparison.',
  }),
  collectionCrew: point(2, 'people / truck shift', {
    source: 'Halifax Regional Council · Cart Based Garbage and Recycling Collection, Appendix D',
    year: 2020,
    url: 'https://cdn.halifax.ca/sites/default/files/documents/city-hall/regional-council/200623rc61.pdf#page=20',
    confidence: 'assumption',
    note: 'Applies the reported manual crew of one driver and one helper to each modelled daily truck assignment. Mechanised routes can use a one-person crew.',
  }, [1, 2]),
  incineratorStaff: point(70, 'people / reference plant', fengrun),
  incineratorCapacity: point(1000, 't / operating day', fengrun),
  incineratorOperatingDays: point(333, 'operating days / year', fengrun),
};

import { categories, type Composition } from '../data/schema';
import { record } from './math';

export function compositionMass(generated: number, composition: Composition) {
  return record(categories, key => generated * composition[key]);
}


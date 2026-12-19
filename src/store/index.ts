import { create } from 'zustand';
import { controls } from '../data/constants';
import { loadCountries, starterData, type Dataset } from '../data/catalog';
import { newScenario, type Overrides, type Scenario, type UncertaintyCase } from '../data/scenario';
import { schemaVersion, type RegionProfile } from '../data/schema';
import type { Challenge } from '../data/game';
import type { Language } from '../i18n';
import { autosaveDelay, mirror, mirroredLanguage, parseSnapshot, readSnapshot, writeSnapshot, type Snapshot } from './storage';

const date = () => new Date().toISOString();
const id = () => globalThis.crypto?.randomUUID?.() ?? date() + Math.random().toString(36).slice(2);
export function freshScenario(regionId = controls.presets.city, name = '') {
  return newScenario(regionId, id(), name, date());
}

interface State {
  scenario: Scenario;
  scenarios: Scenario[];
  data: Dataset;
  countries: RegionProfile[];
  ready: boolean;
  storageError?: 'unavailable' | 'unreadable';
  ensureCountries: () => Promise<void>;
  language: Language;
  badges: Challenge[];
  award: (key: Challenge) => void;
  setHorizon: (year?: number) => void;
  setLanguage: (language: Language) => void;
  setRegion: (region: string) => void;
  setCustom: (referenceId: string, name: string) => void;
  setCase: (choice: UncertaintyCase) => void;
  setOverrides: (overrides: Partial<Overrides>) => void;
  createScenario: (name: string) => void;
  openScenario: (id: string) => void;
  copyScenario: (name: string) => void;
  renameScenario: (name: string) => void;
  removeScenario: () => void;
  snapshot: () => Snapshot;
  importFile: (text: string) => Promise<void>;
  clearStorage: () => Promise<boolean>;
}

let pending: Promise<void> | undefined;
let hydration: Promise<void> | undefined;
let debounce: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<unknown> = Promise.resolve();
let protectExistingData = false;
let clearing = false;

function enqueue(snapshot: Snapshot | null) {
  const next = writes.then(async () => {
    await writeSnapshot(snapshot);
    mirror(snapshot);
  });
  writes = next.catch(() => {});
  return next;
}

const initial = freshScenario();
export const useStore = create<State>((set, get) => {
  const update = (patch: Partial<Scenario>) => set(({ scenario, scenarios }) => {
    const next = { ...scenario, ...patch, updatedAt: date() };
    return { scenario: next, scenarios: scenarios.map(item => item.id === next.id ? next : item) };
  });
  const insert = (scenario: Scenario) => set(({ scenarios }) => ({ scenario, scenarios: [...scenarios, scenario] }));
  return {
    scenario: initial, scenarios: [initial], badges: [], language: mirroredLanguage() ?? 'zh', ready: false,
    countries: [], data: starterData,
    ensureCountries: () => {
      if (get().countries.length) return Promise.resolve();
      pending ??= loadCountries().then(countries => {
        set({ countries, data: { ...starterData, ...Object.fromEntries(countries.map(country => [country.id, country])) } });
      }).finally(() => { pending = undefined; });
      return pending;
    },
    setLanguage: language => set({ language }),
    setRegion: regionId => update({ regionId, overrides: {}, customCity: undefined, horizonYear: undefined }),
    setCustom: (referenceId, name) => update({
      regionId: 'custom', overrides: { population: get().scenario.overrides.population },
      customCity: { referenceId, name },
    }),
    setCase: uncertaintyCase => update({ uncertaintyCase }),
    setHorizon: horizonYear => update({ horizonYear }),
    award: key => set(({ badges }) => badges.includes(key) ? {} : { badges: [...badges, key] }),
    setOverrides: overrides => update({ overrides: { ...get().scenario.overrides, ...overrides } }),
    createScenario: name => insert(freshScenario(controls.presets.city, name)),
    openScenario: current => {
      const scenario = get().scenarios.find(item => item.id === current);
      if (scenario) set({ scenario });
    },
    copyScenario: name => insert({ ...get().scenario, id: id(), name: name.slice(0, 120), createdAt: date(), updatedAt: date() }),
    renameScenario: name => update({ name }),
    removeScenario: () => set(({ scenario, scenarios }) => {
      const others = scenarios.filter(item => item.id !== scenario.id);
      const next = others.at(-1) ?? freshScenario();
      return { scenario: next, scenarios: others.length ? others : [next] };
    }),
    snapshot: () => ({
      app: 'wastesim', schemaVersion, exportedAt: date(),
      settings: { currentId: get().scenario.id, language: get().language, badges: get().badges },
      scenarios: get().scenarios.map(item => item.name ? item : { ...item, name: 'WasteSim' }),
    }),
    importFile: async text => {
      const file = parseSnapshot(JSON.parse(text) as unknown);
      await validateReferences(file);
      const merged = new Map(get().scenarios.map(item => [item.id, item]));
      for (const scenario of file.scenarios) merged.set(scenario.id, scenario);
      const next = merged.get(file.settings.currentId ?? '') ?? file.scenarios[0] ?? get().scenario;
      set({ scenarios: [...merged.values()], scenario: next, language: file.settings.language, badges: [...new Set([...get().badges, ...(file.settings.badges ?? [])])] });
    },
    clearStorage: async () => {
      clearTimeout(debounce);
      clearing = true;
      try {
        await enqueue(null);
        protectExistingData = false;
        const scenario = freshScenario();
        set({ scenario, scenarios: [scenario], language: 'zh', badges: [], storageError: undefined });
        return true;
      } catch {
        set({ storageError: 'unavailable' });
        return false;
      } finally {
        clearing = false;
      }
    },
  };
});

async function validateReferences(snapshot: Snapshot) {
  const references = snapshot.scenarios.map(scenario => scenario.customCity?.referenceId ?? scenario.regionId);
  if (references.some(reference => !useStore.getState().data[reference])) await useStore.getState().ensureCountries();
  for (const reference of references) {
    if (!useStore.getState().data[reference]) throw new Error('Unknown region / 未知地区: ' + reference);
  }
}

export function hydrate() {
  hydration ??= (async () => {
    try {
      const snapshot = await readSnapshot();
      if (snapshot) {
        await validateReferences(snapshot);
        const active = snapshot.scenarios.find(item => item.id === snapshot.settings.currentId) ?? snapshot.scenarios[0] ?? initial;
        useStore.setState({ scenarios: snapshot.scenarios.length ? snapshot.scenarios : [initial], scenario: active, language: snapshot.settings.language, badges: snapshot.settings.badges ?? [] });
      }
    } catch {
      protectExistingData = true;
      useStore.setState({ storageError: 'unreadable' });
    } finally {
      useStore.setState({ ready: true });
    }
  })();
  return hydration;
}

useStore.subscribe((state, previous) => {
  if (!state.ready || clearing || protectExistingData || (state.scenarios === previous.scenarios &&
      state.language === previous.language && state.scenario.id === previous.scenario.id && state.badges === previous.badges)) return;
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    enqueue(useStore.getState().snapshot()).then(
      () => useStore.setState({ storageError: undefined }),
      () => useStore.setState({ storageError: 'unavailable' }),
    );
  }, autosaveDelay);
});


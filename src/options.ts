import type { TabsOptions as Options } from './types';

interface ObjectCtor extends ObjectConstructor {
  entries<K extends string, V>(o: Partial<Record<K, V>>): [K, V][];
}

// biome-ignore lint: enhanced type definitions for Object constructor
declare const Object: ObjectCtor;

export function resolveOptions(defaults: Options, source: Partial<Options>): Options {
  const merged = {
    ...defaults,
    ...source,
    selector: { ...defaults.selector, ...(source.selector ?? {}) },
  };

  if (typeof merged.avoidDuplicates !== 'boolean') {
    const avoidDuplicates = defaults.avoidDuplicates;
    console.warn(`Invalid avoidDuplicates option. Fallback: ${avoidDuplicates}.`);
    merged.avoidDuplicates = avoidDuplicates;
  }

  if (typeof merged.manual !== 'boolean') {
    const manual = defaults.manual;
    console.warn(`Invalid manual option. Fallback: ${manual}.`);
    merged.manual = manual;
  }

  const { selector } = merged;

  for (const [name, value] of Object.entries(defaults.selector)) {
    try {
      document.querySelector(selector[name]);
    } catch {
      console.warn(`Invalid ${name} selector. Fallback: '${value}'.`);
      selector[name] = value;
    }
  }

  return merged;
}

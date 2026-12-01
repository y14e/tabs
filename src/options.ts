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
    animation: { ...defaults.animation, ...(source.animation ?? {}) },
    selector: { ...defaults.selector, ...(source.selector ?? {}) },
  };
  const mergedAnimation = merged.animation;
  const duration = mergedAnimation.duration;
  const defaultAnimation = defaults.animation;

  if (typeof duration !== 'number' || Number.isNaN(duration)) {
    const duration = defaultAnimation.duration;
    console.warn(`Invalid animation duration. Fallback: ${duration} (ms).`);
    mergedAnimation.duration = duration;
  }

  if (duration < 0) {
    console.warn('Invalid animation duration. Fallback: 0 (ms).');
    mergedAnimation.duration = 0;
  }

  if (!CSS.supports('animation-timing-function', mergedAnimation.easing)) {
    const easing = defaultAnimation.easing;
    console.warn(`Invalid animation easing. Fallback: '${easing}'.`);
    mergedAnimation.easing = easing;
  }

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

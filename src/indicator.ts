import { onAnimationsEnd } from '@y14e/animation';
import type { TabsOptions as Options } from './types';

export class Indicator {
  #element: HTMLElement;
  #listElement: HTMLElement | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #mutationObserver: MutationObserver | null = null;

  constructor(element: HTMLElement, settings: Options) {
    this.#element = element;
    this.#listElement = element.closest(settings.selector.list);

    if (!this.#listElement) {
      return;
    }

    this.#resizeObserver = new ResizeObserver(this.#update);
    const tab = this.#getActiveTab();

    if (!tab) {
      return;
    }

    this.#resizeObserver.observe(tab);
    this.#mutationObserver = new MutationObserver(this.#onMutate);
    this.#mutationObserver.observe(this.#listElement, {
      attributeFilter: ['aria-selected'],
      subtree: true,
    });
  }

  #onAnimationsEnd = (): void => {
    const tab = this.#getActiveTab();

    if (!tab) {
      return;
    }

    tab.prepend(this.#element);
    this.#resizeObserver?.observe(tab);
  };

  #onMutate = (): void => {
    this.#resizeObserver?.disconnect();
    this.#listElement?.prepend(this.#element);
    this.#update();
    onAnimationsEnd(this.#element, this.#onAnimationsEnd);
  };

  #update = (): void => {
    const prefix = '--tabs-active-tab-';

    if (!this.#listElement) {
      return;
    }

    const { left: ll, top: lt, right: lr, bottom: lb } = this.#listElement.getBoundingClientRect();
    const tab = this.#getActiveTab();

    if (!tab) {
      return;
    }

    const {
      left: tl,
      top: tt,
      right: tr,
      bottom: tb,
      width: tw,
      height: th,
    } = tab.getBoundingClientRect();

    for (const [prop, value] of Object.entries({
      [`${prefix}left`]: `${tl - ll}px`,
      [`${prefix}top`]: `${tt - lt}px`,
      [`${prefix}right`]: `${lr - tr}px`,
      [`${prefix}bottom`]: `${lb - tb}px`,
      [`${prefix}width`]: `${tw}px`,
      [`${prefix}height`]: `${th}px`,
    })) {
      this.#element.style.setProperty(prop, value);
    }
  };

  destroy(): void {
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    this.#mutationObserver?.disconnect();
    this.#mutationObserver = null;
    const { style } = this.#element;

    for (const prop of ['left', 'top', 'right', 'bottom', 'width', 'height'] as const) {
      style.removeProperty(`--tabs-active-tab-${prop}`);
    }

    style.cssText || this.#element.removeAttribute('style');
    this.#listElement = null;
  }

  #getActiveTab = (): HTMLElement | null => {
    return this.#listElement?.querySelector('[aria-selected="true"]') ?? null;
  };
}

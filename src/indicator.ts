import { restoreAttributes, saveAttributes } from '@y14e/attribute-utils';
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

    saveAttributes(this.#element, 'style');
    this.#resizeObserver = new ResizeObserver(this.#update);
    this.#resizeObserver.observe(this.#listElement);
    this.#mutationObserver = new MutationObserver(this.#update);
    this.#mutationObserver.observe(this.#listElement, {
      attributeFilter: ['aria-selected'],
      subtree: true,
    });
  }

  #update = (): void => {
    if (!this.#element.checkVisibility()) {
      return;
    }

    const prefix = '--tabs-active-tab-';

    if (!this.#listElement) {
      return;
    }

    const { left: ll, top: lt, right: lr, bottom: lb } = this.#listElement.getBoundingClientRect();
    const tab = this.#listElement.querySelector('[aria-selected="true"]');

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
    restoreAttributes(this.#element);
    this.#listElement = null;
  }
}

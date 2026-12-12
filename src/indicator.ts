import type { TabsOptions as Options } from './types';

export class Indicator {
  #element: HTMLElement;
  #listElement: HTMLElement | null = null;
  #animation: Animation | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #mutationObserver: MutationObserver | null = null;

  constructor(element: HTMLElement, settings: Options) {
    this.#element = element;
    this.#listElement = element.closest(settings.selector.list);

    if (!this.#listElement) {
      return;
    }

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

    if (!this.#listElement) {
      return;
    }

    const tab = this.#listElement.querySelector('[aria-selected="true"]');

    if (!tab) {
      return;
    }

    const isHorizontal = this.#listElement.ariaOrientation !== 'vertical';

    const { x: tx, y: ty, width: tw, height: th } = tab.getBoundingClientRect();
    const { x: lx, y: ly } = this.#listElement.getBoundingClientRect();
    Object.assign(this.#element.style, {
      [`${isHorizontal ? 'left' : 'top'}`]: `${isHorizontal ? tx - lx : ty - ly}px`,
      [`${isHorizontal ? 'width' : 'height'}`]: `${isHorizontal ? tw : th}px`,
    });
  };

  async destroy(force = false): Promise<void> {
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    this.#mutationObserver?.disconnect();
    this.#mutationObserver = null;

    if (!this.#animation) {
      return;
    }

    if (!force) {
      try {
        await this.#animation.finished;
      } catch {}
    }

    this.#animation.cancel();
    this.#animation = null;
    this.#listElement = null;
  }
}

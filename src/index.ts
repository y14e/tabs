import { onAnimationsEnd } from '@y14e/animation';
import { addAttributeToken, restoreAttributes, saveAttributes } from '@y14e/attribute-utils';
import { generateBase62Random } from '@y14e/basen';
import { Button } from '@y14e/button';
import { createRovingTabIndex } from '@y14e/roving-tabindex';
import { hasFocusable } from 'power-focusable';
import { defaults } from './defaults';
import { Indicator } from './indicator';
import { resolveOptions } from './options';
import type { Binding, TabsOptions as Options } from './types';

export class Tabs {
  static defaults: Partial<Options> = {};

  #element!: HTMLElement;
  #settings!: Options;
  #listElements!: HTMLElement[];
  #tabElements!: HTMLElement[];
  #indicatorElements!: HTMLElement[];
  #panelsElement!: HTMLElement | null;
  #panelElements!: HTMLElement[];
  #bindings = new WeakMap<HTMLElement, Binding>();
  #controller: AbortController | null = null;
  #cleanupsRovingTabIndex: (() => void)[] = [];
  #buttons: Button[] = [];
  #indicators: Indicator[] = [];
  #isDestroyed = false;

  constructor(element: HTMLElement, options: Partial<Options> = {}) {
    if (!(element instanceof HTMLElement)) {
      throw new TypeError('Invalid element');
    }

    if (element.hasAttribute('data-tabs-initialized')) {
      console.warn('Already initialized');
      return;
    }

    this.#element = element;
    this.#settings = resolveOptions(resolveOptions(defaults, Tabs.defaults), options);
    const { selector } = this.#settings;
    const NOT_NESTED = `:not(:scope ${selector.panel} *)`;
    this.#listElements = [
      ...this.#element.querySelectorAll<HTMLElement>(`${selector.list}${NOT_NESTED}`),
    ];

    if (!this.#listElements.length) {
      console.warn('Missing list elements');
      return;
    }

    this.#tabElements = [
      ...this.#element.querySelectorAll<HTMLElement>(`${selector.tab}${NOT_NESTED}`),
    ];

    if (!this.#tabElements.length) {
      console.warn('Missing tab elements');
      return;
    }

    this.#indicatorElements = [
      ...this.#element.querySelectorAll<HTMLElement>(`${selector.indicator}${NOT_NESTED}`),
    ];
    this.#panelsElement = this.#element.querySelector<HTMLElement>(selector.panels);

    if (!this.#panelsElement) {
      console.warn('Missing panels element');
      return;
    }

    this.#panelElements = [
      ...this.#element.querySelectorAll<HTMLElement>(`${selector.panel}${NOT_NESTED}`),
    ];
    const { length } = this.#panelElements;

    if (!length) {
      console.warn('Missing panel elements');
      return;
    }

    const tabs: HTMLElement[][] = [];

    this.#tabElements.forEach((tab, i) => {
      const index = i % length;
      const tabsByIndex = tabs[index] ?? [];
      tabsByIndex.push(tab);
      tabs[index] = tabsByIndex;
      const panel = this.#panelElements[index];

      if (!panel) {
        return;
      }

      const binding = { panel, tabs: tabsByIndex };
      this.#bindings.set(tab, binding);
      i < length && this.#bindings.set(panel, binding);
    });

    this.#initialize();
  }

  activate(tab_or_panel: HTMLElement): void {
    if (this.#isDestroyed) {
      return;
    }

    const { selector } = this.#settings;

    if (
      (!tab_or_panel.matches(selector.tab) && !tab_or_panel.matches(selector.panel)) ||
      !this.#bindings.has(tab_or_panel)
    ) {
      console.warn('Invalid tab or panel element');
      return;
    }

    const { tabs, panel } = this.#bindings.get(tab_or_panel) ?? {};
    const tab = tabs?.[0];

    if (!tab || !panel) {
      return;
    }

    if (tab.ariaSelected === 'true') {
      return;
    }

    if (!this.#panelsElement) {
      return;
    }

    /*/
    const or = this.#tabElements
      .find((v) => v.ariaSelected === 'true')
      ?.getBoundingClientRect() ?? { x: Infinity, y: Infinity };
    const nr = tab.getBoundingClientRect();
    this.#panelsElement.setAttribute(
      'data-activation-direction',
      `${nr.x !== or.x ? (nr.x < or.x ? 'left' : 'right') : ''} ${nr.y !== or.y ? (nr.y < or.y ? 'up' : 'down') : ''}`.trim(),
    );
    //*/

    for (const t of this.#tabElements) {
      const shouldActivate = this.#bindings.get(t)?.tabs.some((v) => v === tab);
      t.ariaSelected = `${shouldActivate}`;
      t.tabIndex = shouldActivate && !this.#isAvoidedTab(t) ? 0 : -1;
    }

    // Precompute panels sizes
    const sizes = {
      height: this.#panelsElement.offsetHeight,
      width: this.#panelsElement.offsetWidth,
    };

    // Change panel attributes
    for (const p of this.#panelElements) {
      const tab = this.#bindings.get(p)?.tabs[0];

      if (tab && this.#isFocusable(tab)) {
        if (p === panel) {
          // Activate
          p.removeAttribute('data-hidden');
          p.hidden = false;

          if (!this.#hasFocusable(p)) {
            p.tabIndex = 0;
          }
        } else {
          // Deactivate
          p.setAttribute('data-hidden', '');
          p.removeAttribute('tabindex');
        }
      }
    }

    // Animate panels
    const props = ['height', 'width'] as const;
    const { style } = this.#panelsElement;
    const prefix = '--tabs-active-panel-';

    for (const prop of props) {
      style.setProperty(`${prefix}${prop}`, `${sizes[prop]}px`);
    }

    void this.#panelsElement.offsetHeight; // Force reflow

    for (const prop of props) {
      style.setProperty(
        `${prefix}${prop}`,
        `${{ height: panel.scrollHeight, width: panel.scrollWidth }[prop]}px`,
      );
    }

    onAnimationsEnd(
      this.#panelsElement,
      this.#onPanelsAnimationsEnd.bind(this),
      this.#controller?.signal,
    );
  }

  destroy(): void {
    if (this.#isDestroyed) {
      return;
    }

    this.#isDestroyed = true;
    this.#controller?.abort();
    this.#controller = null;
    this.#cleanupsRovingTabIndex.forEach((v) => v());
    this.#cleanupsRovingTabIndex.length = 0;
    this.#buttons.forEach((v) => v.destroy());
    this.#buttons.length = 0;
    this.#indicators.forEach((v) => v.destroy());
    this.#indicators.length = 0;
    restoreAttributes([...this.#listElements, ...this.#tabElements, ...this.#panelElements]);

    if (this.#panelsElement) {
      const { style } = this.#panelsElement;
      style.removeProperty('--tabs-active-panel-height');
      style.removeProperty('--tabs-active-panel-width');
      style.cssText || this.#panelsElement.removeAttribute('style');
    }

    for (const panel of this.#panelElements) {
      panel.removeAttribute('data-hidden');
    }

    this.#listElements.length = 0;
    this.#tabElements.length = 0;
    this.#panelsElement = null;
    this.#panelElements.length = 0;
    this.#element.removeAttribute('data-tabs-initialized');
  }

  #initialize(): void {
    saveAttributes(this.#listElements, ['aria-hidden', 'role']);
    saveAttributes(this.#tabElements, ['aria-controls', 'id', 'role', 'tabindex']);

    if (!this.#panelsElement) {
      return;
    }

    saveAttributes(this.#panelElements, [
      'aria-controls',
      'aria-labelledby',
      'id',
      'role',
      'tabindex',
    ]);
    const { avoidDuplicates, manual, selector } = this.#settings;
    this.#controller = new AbortController();
    const { signal } = this.#controller;

    this.#listElements.forEach((list, i) => {
      if (avoidDuplicates && i) {
        list.ariaHidden = 'true';
      }

      list.role = 'tablist';
    });

    this.#tabElements.forEach((tab, i) => {
      const id = generateBase62Random(4);
      const panel = this.#panelElements[i % this.#panelElements.length];

      if (!panel) {
        return;
      }

      panel.id ||= `tabs-panel-${id}`;
      addAttributeToken(tab, 'aria-controls', panel.id);

      if (!tab.hasAttribute('aria-selected')) {
        tab.ariaSelected = 'false';
      }

      tab.id ||= `tabs-tab-${id}`;
      tab.role = 'tab';
      tab.addEventListener('click', this.#onTabClick, { signal });
      tab.addEventListener('focus', this.#onTabFocus, { signal });
      manual || tab.addEventListener('mousedown', this.#onTabMouseDown, { signal });
      this.#buttons.push(new Button(tab, { internal: true }));
      addAttributeToken(panel, 'aria-labelledby', tab.id);
    });

    this.#indicators = this.#indicatorElements.map((v) => new Indicator(v, this.#settings));

    for (const panel of this.#panelElements) {
      if (!panel.hidden) {
        if (!this.#hasFocusable(panel)) {
          panel.tabIndex = 0;
        }
      } else {
        panel.setAttribute('data-hidden', '');
      }

      panel.role = 'tabpanel';
      panel.addEventListener('beforematch', this.#onPanelBeforeMatch, { signal });
    }

    for (const list of this.#listElements) {
      this.#cleanupsRovingTabIndex.push(
        createRovingTabIndex(list, {
          direction: () => {
            const orientation = list.ariaOrientation;
            return orientation === 'vertical'
              ? 'vertical'
              : orientation === 'undefined'
                ? 'both'
                : 'horizontal';
          },
          selector: selector.tab,
          wrap: true,
        }),
      );

      for (const tab of list.querySelectorAll<HTMLElement>(selector.tab)) {
        tab.tabIndex = tab.ariaSelected === 'true' && !this.#isAvoidedTab(tab) ? 0 : -1;
      }
    }

    this.#element.setAttribute('data-tabs-initialized', '');
  }

  #onTabClick = (event: MouseEvent): void => {
    event.preventDefault();
    const tab = event.currentTarget;

    if (!(tab instanceof HTMLElement)) {
      return;
    }

    this.activate(tab);
  };

  #onTabFocus = (event: FocusEvent): void => {
    const tab = event.currentTarget;

    if (!(tab instanceof HTMLElement)) {
      return;
    }

    this.#settings.manual || tab.click();
    this.#isAvoidedTab(tab) && tab.blur();
  };

  #onTabMouseDown = (event: MouseEvent): void => {
    if (event.button === 2) {
      event.preventDefault();
    }
  };

  #onPanelsAnimationsEnd(): void {
    if (!this.#panelsElement) {
      return;
    }

    this.#panelsElement.style.setProperty('--tabs-active-panel-height', 'auto');
    this.#panelsElement.style.setProperty('--tabs-active-panel-width', 'auto');

    for (const panel of this.#panelElements) {
      const tab = this.#bindings.get(panel)?.tabs[0];

      if (!tab) {
        continue;
      }

      if (!panel.hasAttribute('data-hidden')) {
        if (this.#isFocusable(tab)) {
          panel.hidden = false;
        }
      } else {
        if (this.#isFocusable(tab)) {
          panel.hidden = 'until-found';
        } else {
          panel.hidden = true;
        }
      }
    }
  }

  #onPanelBeforeMatch = (event: Event): void => {
    const panel = event.currentTarget;

    if (!(panel instanceof HTMLElement)) {
      return;
    }

    this.activate(panel);
  };

  #hasFocusable(container: HTMLElement): boolean {
    return hasFocusable(container, { skipVisibilityCheck: true });
  }

  #isAvoidedTab(tab: HTMLElement): boolean {
    const { tabs } = this.#bindings.get(tab) ?? {};
    return !!tabs && this.#settings.avoidDuplicates && tabs.indexOf(tab) > 0;
  }

  #isFocusable(element: HTMLElement): boolean {
    return !element.hasAttribute('disabled');
  }
}

export type { Options as TabsOptions };

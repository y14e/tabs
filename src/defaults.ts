import type { TabsOptions as Options } from './types';

export const defaults = {
  avoidDuplicates: false,
  manual: false,
  selector: {
    indicator: '[data-tabs-indicator]',
    list: '[role="tablist"]',
    panel: '[role="tabpanel"]',
    panels: '[data-tabs-panels]',
    tab: '[role="tab"]',
  },
} as const satisfies Options;

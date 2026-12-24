import type { TabsOptions as Options } from './types';

export const defaults = {
  avoidDuplicates: false,
  manual: false,
  selector: {
    content: '[data-tabs-content]',
    indicator: '[data-tabs-indicator]',
    list: '[role="tablist"]',
    panel: '[role="tabpanel"]',
    tab: '[role="tab"]',
  },
} as const satisfies Options;

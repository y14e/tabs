# Tabs

WAI-ARIA compliant [tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) pattern implementation in TypeScript.

> [!TIP]
> The behavior of arrow key navigation changes dynamically depending on the value of the `aria-orientation` attribute.

## Install

```bash
npm i @y14e/tabs
```

```ts
// npm
import { Tabs } from '@y14e/tabs';

// CDNs
import { Tabs } from 'https://esm.sh/@y14e/tabs@<x.x.x>';
// or
import { Tabs } from 'https://cdn.jsdelivr.net/npm/@y14e/tabs@<x.x.x>/+esm';
// or
import { Tabs } from 'https://esm.unpkg.com/@y14e/tabs@<x.x.x>';
```

## Usage

```ts
new Tabs(element, options);
// => Tabs
//
// element: HTMLElement
// options (optional): TabsOptions
```

## 🪄 Options

```ts
interface TabsOptions {
  avoidDuplicates: boolean; // default: false
  manual: boolean;          // default: false
  selector: {
    content: string;        // default: '[data-tabs-content]'
    indicator: string;      // default: '[data-tabs-indicator]'
    list: string;           // default: '[role="tablist"]'
    panel: string;          // default: '[role="tabpanel"]'
    tab: string;            // default: '[role="tab"]'
  };
}
```

### `avoidDuplicates`

If `true`, only the first tab list remains interactive; subsequent duplicates are excluded from focus and navigation.

### ⚙️ Customize defaults

Override the global default settings applied to all tabs instances.

```ts
import { Tabs } from '@y14e/tabs';

Tabs.defaults = {
  manual: true,
};

new Tabs(root);
```

## 📦 APIs

### `activate`

```ts
tabs.activate(tab_or_panel);
// => void
//
// tab_or_panel: HTMLElement
```

### `destroy`

Destroys the instance and cleans up all event listeners.

```ts
tabs.destroy();
// => void
```

## Demo

https://y14e.github.io/tabs/

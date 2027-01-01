export interface TabsOptions {
  avoidDuplicates: boolean;
  manual: boolean;
  selector: {
    indicator: string;
    list: string;
    panel: string;
    panels: string;
    tab: string;
  };
}

export type Binding = {
  panel: HTMLElement;
  tabs: ReadonlyArray<HTMLElement>;
};

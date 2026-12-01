export interface TabsOptions {
  animation: {
    duration: number;
    easing: string;
  };
  avoidDuplicates: boolean;
  manual: boolean;
  selector: {
    content: string;
    indicator: string;
    list: string;
    panel: string;
    tab: string;
  };
}

export type Binding = {
  panel: HTMLElement;
  tabs: ReadonlyArray<HTMLElement>;
};

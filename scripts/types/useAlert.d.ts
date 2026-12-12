export interface AlertOptions {
  message?: string;
  title?: string | null;
  type?: string;
  position?: string;
  duration?: number;
  showClose?: boolean;
  pauseOnHover?: boolean;
  showProgress?: boolean;
  icon?: string | null;
  customIcon?: unknown;
  actions?: unknown[];
  allowHtml?: boolean;
}

type Notify = (message: string, options?: AlertOptions) => number;
export declare function useAlert(): {
  alerts: import('vue').Ref<Array<AlertOptions & { id: number }>>;
  addAlert(options?: AlertOptions): number;
  removeAlert(id: number): void;
  pauseAlert(id: number): void;
  resumeAlert(id: number): void;
  clearAll(): void;
  api(): {
    open(options?: AlertOptions): number;
    info: Notify;
    success: Notify;
    warning: Notify;
    error: Notify;
  };
};

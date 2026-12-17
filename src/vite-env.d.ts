/// <reference types="vite/client" />

declare const __APP_VERSION__: string

interface Window {
  ipcRenderer: {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    invoke(channel: string, ...args: any[]): Promise<any>
    on(channel: string, listener: (event: any, ...args: any[]) => void): void
    off(channel: string, ...args: any[]): void
    send(channel: string, ...args: any[]): void
    /* eslint-enable @typescript-eslint/no-explicit-any */
  }
}

/// <reference types="vite/client" />

interface BotpressWebchatApi {
  initialized?: boolean;
  open?: () => void;
  close?: () => void;
  toggle?: () => void;
  config?: (options: {
    configuration?: {
      fabImage?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  }) => void;
  sendMessage?: (message: string) => Promise<void> | void;
  sendEvent?: (event: { type: string; [key: string]: unknown }) => void;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  off?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    botpress?: BotpressWebchatApi;
    botpressWebChat?: BotpressWebchatApi;
  }
}

export {};

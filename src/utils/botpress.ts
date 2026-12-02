const ENTREPRENEUR_BOTPRESS_MESSAGE =
  'Hola, me interesa conocer cómo emprender desde casa con Kichi y Oriflame.';

export const BOTPRESS_FAB_AVATAR_URL =
  'https://drive.google.com/thumbnail?id=1KPeqwsWBdE6iftrwGEiJMAqK4bkC8k9E&sz=w400';

const HIDE_DEFAULT_FAB_STYLE_ID = 'kichi-hide-bp-default-fab';

const HIDE_DEFAULT_FAB_CSS = `
  .bpFabWrapper,
  .bpFab,
  .bpFabContainer,
  .bpFabIcon,
  .bpFabImage,
  .bpUnreadMessage,
  #bp-unread-message-count,
  #fab-root > .bpFabWrapper {
    display: none !important;
    visibility: hidden !important;
    opacity: 0 !important;
    width: 0 !important;
    height: 0 !important;
    pointer-events: none !important;
  }
`;

/**
 * Oculta el botón flotante por defecto que inyecta Botpress dentro de #fab-root
 * (manteniendo intacta la ventana del chat .bpWebchat) y notifica si el chat está abierto.
 */
export function observeBotpressDefaultFab(
  onChatOpenChange?: (isOpen: boolean) => void
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let shadowObserver: MutationObserver | null = null;
  let bodyObserver: MutationObserver | null = null;
  let pollTimer: number | null = null;

  const syncShadowDom = () => {
    const fabHost = document.getElementById('fab-root');
    const shadow = fabHost?.shadowRoot;
    if (!shadow) return false;

    if (!shadow.getElementById(HIDE_DEFAULT_FAB_STYLE_ID)) {
      const styleEl = document.createElement('style');
      styleEl.id = HIDE_DEFAULT_FAB_STYLE_ID;
      styleEl.textContent = HIDE_DEFAULT_FAB_CSS;
      shadow.appendChild(styleEl);
    }

    if (onChatOpenChange) {
      const isOpen = Boolean(shadow.querySelector('.bpWebchat[data-open="true"]'));
      onChatOpenChange(isOpen);
    }

    if (!shadowObserver) {
      shadowObserver = new MutationObserver(() => {
        syncShadowDom();
      });
      shadowObserver.observe(shadow, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-open', 'class', 'style'],
      });
    }

    return true;
  };

  if (!syncShadowDom()) {
    let attempts = 0;
    pollTimer = window.setInterval(() => {
      attempts += 1;
      if (syncShadowDom() || attempts >= 80) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      }
    }, 150);
  }

  bodyObserver = new MutationObserver(() => {
    if (document.getElementById('fab-root')?.shadowRoot) {
      syncShadowDom();
    }
  });
  bodyObserver.observe(document.body, { childList: true, subtree: true });

  return () => {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    shadowObserver?.disconnect();
    bodyObserver?.disconnect();
  };
}

/**
 * Abre la burbuja oficial de Botpress Webchat v5.0 y, si se indica un mensaje inicial,
 * lo envía automáticamente en nombre del usuario una sola vez cuando el chat está listo.
 */
export function openBotpressChat(initialMessage?: string): void {
  if (typeof window === 'undefined') return;

  let messageSent = false;

  const trySendMessage = async (): Promise<boolean> => {
    if (!initialMessage || messageSent) return true;
    const bp = window.botpress;
    if (bp && typeof bp.sendMessage === 'function') {
      try {
        messageSent = true;
        await bp.sendMessage(initialMessage);
        return true;
      } catch {
        messageSent = false;
        return false;
      }
    }
    return false;
  };

  const openWidget = (): boolean => {
    const bp = window.botpress;
    if (bp && typeof bp.open === 'function') {
      bp.open();
      return true;
    }

    if (typeof window.botpressWebChat?.sendEvent === 'function') {
      window.botpressWebChat.sendEvent({ type: 'show' });
      return true;
    }

    const fabShadow = document.getElementById('fab-root')?.shadowRoot;
    const shadowFab = fabShadow?.querySelector<HTMLElement>('.bpFab, [data-name="fab"]');
    if (shadowFab) {
      shadowFab.click();
      return true;
    }

    return false;
  };

  const opened = openWidget();

  if (!initialMessage) {
    if (!opened) {
      window.setTimeout(() => {
        openWidget();
      }, 350);
    }
    return;
  }

  // Suscribirse a eventos de Botpress v5 por si aún está inicializando o abriendo
  const bp = window.botpress;
  if (bp && typeof bp.on === 'function') {
    const handleReadyOrOpened = () => {
      void trySendMessage();
    };
    bp.on('webchat:ready', handleReadyOrOpened);
    bp.on('webchat:opened', handleReadyOrOpened);
  }

  // Intento inmediato y reintentos escalonados si el script todavía está cargando
  void (async () => {
    if (!opened) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      openWidget();
    }

    const sentNow = await trySendMessage();
    if (!sentNow) {
      window.setTimeout(() => {
        void trySendMessage();
      }, 450);
      window.setTimeout(() => {
        void trySendMessage();
      }, 1000);
    }
  })();
}

export { ENTREPRENEUR_BOTPRESS_MESSAGE };

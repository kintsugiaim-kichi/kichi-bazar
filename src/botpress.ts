const ENTREPRENEUR_BOTPRESS_MESSAGE =
  'Hola, me interesa conocer cómo emprender desde casa con Kichi y Oriflame.';

export const BOTPRESS_FAB_AVATAR_URL =
  'https://drive.google.com/thumbnail?id=1KPeqwsWBdE6iftrwGEiJMAqK4bkC8k9E&sz=w400';

const FAB_STYLE_ID = 'kichi-bp-fab-rose-gold-style';

const FAB_CUSTOM_CSS = `
  .bpFab {
    width: 64px !important;
    height: 64px !important;
    aspect-ratio: 1 / 1 !important;
    border-radius: 9999px !important;
    overflow: hidden !important;
    padding: 0 !important;
    box-sizing: border-box !important;
    background: linear-gradient(135deg, #FDF5F2 0%, #FBEAE2 100%) !important;
    border: 2.5px solid #D99B8E !important;
    box-shadow:
      0 10px 26px -6px rgba(181, 101, 96, 0.44),
      0 0 0 1px rgba(235, 210, 164, 0.75) !important;
  }

  .bpFabImage {
    width: 100% !important;
    height: 100% !important;
    aspect-ratio: 1 / 1 !important;
    border-radius: 9999px !important;
    object-fit: cover !important;
    object-position: center !important;
    display: block !important;
    opacity: 1 !important;
  }

  .bpFabImage:hover {
    opacity: 0.96 !important;
  }
`;

/**
 * Configura la imagen circular personalizada del botón flotante de Botpress
 * con borde rosa oro suave dentro del shadow DOM de #fab-root,
 * sin alterar la conexión ni la configuración del bot.
 */
export function initBotpressFloatingAvatar(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let configured = false;
  let shadowObserver: MutationObserver | null = null;
  let bodyObserver: MutationObserver | null = null;
  let pollTimer: number | null = null;

  const styleShadowFab = () => {
    const fabHost = document.getElementById('fab-root');
    const shadow = fabHost?.shadowRoot;
    if (!shadow) return false;

    if (!shadow.getElementById(FAB_STYLE_ID)) {
      const styleEl = document.createElement('style');
      styleEl.id = FAB_STYLE_ID;
      styleEl.textContent = FAB_CUSTOM_CSS;
      shadow.appendChild(styleEl);
    }

    const fabImg = shadow.querySelector<HTMLImageElement>('img.bpFabImage');
    if (fabImg) {
      if (fabImg.referrerPolicy !== 'no-referrer') {
        fabImg.referrerPolicy = 'no-referrer';
      }
      if (fabImg.getAttribute('alt') !== 'Asistente virtual Kichi BAZAR') {
        fabImg.setAttribute('alt', 'Asistente virtual Kichi BAZAR');
      }
    }

    if (!shadowObserver) {
      shadowObserver = new MutationObserver(() => {
        styleShadowFab();
      });
      shadowObserver.observe(shadow, { childList: true, subtree: true });
    }

    return true;
  };

  const applyFabConfiguration = () => {
    const bp = window.botpress;
    if (!bp || typeof bp.config !== 'function' || !bp.initialized) {
      return false;
    }

    if (!configured) {
      configured = true;
      bp.config({
        configuration: {
          fabImage: BOTPRESS_FAB_AVATAR_URL,
        },
      });
    }

    styleShadowFab();
    return true;
  };

  const handleInitialized = () => {
    applyFabConfiguration();
  };

  if (!applyFabConfiguration()) {
    window.botpress?.on?.('webchat:initialized', handleInitialized);

    let attempts = 0;
    pollTimer = window.setInterval(() => {
      attempts += 1;
      const done = applyFabConfiguration();
      if (done && styleShadowFab()) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      } else if (attempts >= 80 && pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    }, 150);
  }

  bodyObserver = new MutationObserver(() => {
    if (document.getElementById('fab-root')?.shadowRoot) {
      styleShadowFab();
    }
  });
  bodyObserver.observe(document.body, { childList: true, subtree: true });

  return () => {
    window.botpress?.off?.('webchat:initialized', handleInitialized);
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

    const bpButton = document.querySelector<HTMLElement>(
      '#bp-web-widget-container button, [id*="botpress"] button, button[aria-label*="chat" i]'
    );
    if (bpButton) {
      bpButton.click();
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

import React, { useEffect, useState } from 'react';
import {
  BOTPRESS_FAB_AVATAR_URL,
  observeBotpressDefaultFab,
  openBotpressChat,
} from '../utils/botpress';

const FALLBACK_AVATAR_URL = '/assets/aistudio/logo_kichi_bot_ff4bc4b4.png';

export const BotpressLauncher: React.FC = () => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [imgSrc, setImgSrc] = useState(BOTPRESS_FAB_AVATAR_URL);

  useEffect(() => {
    return observeBotpressDefaultFab((open) => {
      setIsChatOpen(open);
    });
  }, []);

  if (isChatOpen) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => openBotpressChat()}
      aria-label="Abrir chat de Kichi BAZAR"
      className="fixed bottom-[20px] left-[20px] z-[999999] w-16 h-16 aspect-square rounded-full overflow-hidden p-0 bg-[#FDF5F2] border-[2.5px] border-[#D99B8E] ring-1 ring-[#EBD2A4]/75 shadow-[0_12px_28px_-6px_rgba(181,101,96,0.45)] transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48]"
    >
      <img
        src={imgSrc}
        alt="Kichi BAZAR"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => {
          if (imgSrc !== FALLBACK_AVATAR_URL) {
            setImgSrc(FALLBACK_AVATAR_URL);
          }
        }}
        className="w-full h-full object-cover object-center rounded-full block"
      />
    </button>
  );
};

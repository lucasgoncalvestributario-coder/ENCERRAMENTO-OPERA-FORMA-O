import React from 'react';

export const OPERA_OFFICIAL_LOGO_URL = 'https://i.ibb.co/8LsvYyr3/Chat-GPT-Image-25-de-ago-de-2026-15-48-50.png';

interface OperaLogoProps {
  className?: string;
  variant?: 'full' | 'icon' | 'compact';
  glow?: boolean;
}

export const OperaLogo: React.FC<OperaLogoProps> = ({
  className = 'h-10 w-auto',
  glow = false,
}) => {
  return (
    <img
      src={OPERA_OFFICIAL_LOGO_URL}
      alt="Ópera Formação"
      referrerPolicy="no-referrer"
      className={`object-contain select-none transition-all ${
        glow ? 'drop-shadow-[0_0_20px_rgba(212,175,55,0.45)]' : 'drop-shadow-md'
      } ${className}`}
    />
  );
};

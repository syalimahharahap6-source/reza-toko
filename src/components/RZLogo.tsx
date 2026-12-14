import React, { useState } from 'react';

interface RZLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const RZ_LOGO_PATH = '/src/assets/images/rz_brand_logo_1797227855926.jpg';

export const RZLogo: React.FC<RZLogoProps> = ({ size = 'md', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-14 h-14 rounded-xl'
      : 'w-10 h-10 rounded-lg';

  return (
    <div
      className={`${sizeClass} bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={RZ_LOGO_PATH}
          alt="Logo Toko RZ"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 48 48"
          className="w-full h-full p-1"
          aria-label="Logo RZ"
        >
          <polygon
            points="24,3 43,13.5 43,34.5 24,45 5,34.5 5,13.5"
            fill="#FFFFFF"
            stroke="#C89B42"
            strokeWidth="3"
          />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fontFamily="sans-serif"
            fill="#1E293B"
            letterSpacing="-0.5"
          >
            RZ
          </text>
        </svg>
      )}
    </div>
  );
};

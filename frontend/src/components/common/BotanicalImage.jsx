import React, { useState } from 'react';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
      <rect width="600" height="750" fill="#EAE4D7"/>
      <circle cx="300" cy="340" r="140" fill="#D8E6DD"/>
      <path d="M300 450 C300 340, 220 280, 210 210 C275 210, 320 285, 300 450Z" fill="#2D6A4F"/>
      <path d="M300 450 C300 350, 385 280, 395 225 C330 225, 290 295, 300 450Z" fill="#1B4332"/>
      <rect x="245" y="450" width="110" height="90" rx="12" fill="#C86D51"/>
      <text x="300" y="610" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#1B4332">MyPlantHouse Botanical</text>
    </svg>`
  );

export default function BotanicalImage({ src, alt, className = '', style = {} }) {
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={failed || !src ? FALLBACK_SVG : src}
      alt={alt || 'MyPlantHouse botanical specimen'}
      className={className}
      style={style}
      loading="lazy"
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}

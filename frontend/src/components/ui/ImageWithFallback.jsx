import { useState } from 'react';

const FALLBACK_PIZZA_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" fill="none">
      <rect width="800" height="600" fill="#171717"/>
      <circle cx="400" cy="300" r="190" fill="#FF6B2C" fill-opacity="0.18"/>
      <circle cx="400" cy="300" r="150" fill="#FFF9F2" fill-opacity="0.92"/>
      <circle cx="400" cy="300" r="126" fill="#FF6B2C"/>
      <circle cx="355" cy="255" r="18" fill="#FFF9F2"/>
      <circle cx="445" cy="270" r="20" fill="#FFF9F2"/>
      <circle cx="390" cy="345" r="22" fill="#FFF9F2"/>
      <circle cx="450" cy="335" r="14" fill="#16A34A"/>
      <circle cx="345" cy="315" r="12" fill="#16A34A"/>
      <text x="400" y="535" text-anchor="middle" fill="#FFF9F2" font-family="Georgia,serif" font-size="28" font-weight="bold">PIZZORA ARTISAN KITCHEN</text>
    </svg>`
  );

export function ImageWithFallback({
  src,
  alt,
  className = '',
  loading = 'lazy',
}) {
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_PIZZA_SVG);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (imgSrc !== FALLBACK_PIZZA_SVG) {
          setImgSrc(FALLBACK_PIZZA_SVG);
        }
      }}
      className={className}
    />
  );
}

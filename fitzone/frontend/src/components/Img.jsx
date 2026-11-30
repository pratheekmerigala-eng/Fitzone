import { useEffect, useState } from 'react';

// Image with a graceful fallback (initial letter on dark gradient) if the URL is missing or broken.
export default function Img({ src, alt = '', className = '', fallback }) {
  const [bad, setBad] = useState(!src);
  useEffect(() => setBad(!src), [src]);
  if (bad) {
    return (
      <div role="img" aria-label={alt}
        className={`grid place-items-center bg-gradient-to-br from-zinc-800 to-black font-display text-5xl font-extrabold text-flare ${className}`}>
        {(fallback || alt || '?').trim().charAt(0)}
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={`object-cover ${className}`} />;
}

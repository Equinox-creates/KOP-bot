import React, { useEffect, useState } from 'react';

interface BotImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  skeletonClassName?: string;
}

export function BotImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  skeletonClassName = 'w-full h-full',
}: BotImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <div className={`skeleton-loader ${skeletonClassName}`} aria-label={alt} />;
  }

  return (
    <div className={`relative overflow-hidden ${skeletonClassName}`}>
      {!loaded && <div className="absolute inset-0 skeleton-loader" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

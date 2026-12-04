import React, {useEffect, useState} from 'react';
import {Leaf} from 'lucide-react';

interface ResilientImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  /** Use for above-the-fold imagery (for example, the hero) to improve LCP. */
  priority?: boolean;
  sizes?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  priority = false,
  sizes,
}) => {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failedCompletely, setFailedCompletely] = useState(false);

  // Components can be reused for a different article. Reset fallback/error state
  // when its source changes, otherwise the new image can stay stuck on the old fallback.
  useEffect(() => {
    setCurrentSrc(src);
    setFailedCompletely(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setFailedCompletely(true);
    }
  };

  if (failedCompletely) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E7ECE6] text-[#1B4D3E] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-8 h-8 opacity-60 mb-2" />
        <span className="text-xs font-medium text-center text-[#1B4D3E]/80 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      sizes={sizes}
      className={className}
    />
  );
};

import React, {useState} from 'react';
import {Leaf} from 'lucide-react';

interface ResilientImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
}) => {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failedCompletely, setFailedCompletely] = useState(false);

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
      loading="lazy"
      className={className}
    />
  );
};

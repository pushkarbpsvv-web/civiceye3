import { useState } from 'react';
import { CameraOff } from 'lucide-react';

interface HazardPhotoProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

/**
 * Resilient image component with a styled fallback container
 * so broken or missing images never show an unstyled browser placeholder.
 */
export function HazardPhoto({ src, alt, title, className = '' }: HazardPhotoProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE4] text-[#464E5B] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <CameraOff className="w-7 h-7 mb-2 text-[#667080]" aria-hidden="true" />
        <p className="text-xs font-medium text-[#464E5B] max-w-[22ch]">
          {title || 'Civic hazard photograph unavailable'}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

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
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <CameraOff className="w-8 h-8 mb-2 text-slate-400" aria-hidden="true" />
        <p className="text-xs font-medium text-slate-600 max-w-[20ch]">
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

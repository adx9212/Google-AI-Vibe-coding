import { useState } from 'react';
import { Shirt } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  aspectClass?: string;
}

export function EditorialImage({
  src,
  alt,
  title,
  className = '',
  aspectClass = 'aspect-[3/4]',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-[#F3F2EF] flex flex-col items-center justify-center p-6 text-center text-[#57534E] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shirt className="w-8 h-8 stroke-[1.25] text-[#6B2142]/60 mb-3" />
        <span className="font-editorial text-base text-[#161514] line-clamp-2">
          {title || alt}
        </span>
        <span className="text-xs text-[#57534E] mt-1">El Closet de Juli</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full overflow-hidden bg-[#F3F2EF] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.02]"
      />
    </div>
  );
}

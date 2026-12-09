import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [hasError, setHasError] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-base'
        : 'w-10 h-10 text-sm';

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={`Foto profil ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`${sizeClass} rounded-xl object-cover shrink-0 border border-[#E5DFF2] bg-[#F3F0FA]`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-xl shrink-0 border border-[#E1D7F5] bg-[#EFE9FA] text-[#5D3DA6] font-display font-semibold flex items-center justify-center select-none`}
    >
      {initials || 'KN'}
    </div>
  );
}

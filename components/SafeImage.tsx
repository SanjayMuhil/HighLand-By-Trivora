'use client';

import React, { useState } from 'react';
import Image, { ImageProps } from 'next/image';
import { DEFAULT_FALLBACK_IMAGE, safeFolderImage } from '@/src/data/images';

interface SafeImageProps extends Omit<ImageProps, 'onError'> {
  fallbackTitle?: string;
}

export function SafeImage({
  fallbackTitle,
  alt,
  src,
  className = '',
  ...rest
}: SafeImageProps) {
  void fallbackTitle;
  const safeInitial = typeof src === 'string' ? safeFolderImage(src) : src;
  const [failed, setFailed] = useState(false);

  const effectiveSrc = failed ? DEFAULT_FALLBACK_IMAGE : safeInitial;

  return (
    <Image
      src={effectiveSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!failed) setFailed(true);
      }}
      {...rest}
    />
  );
}

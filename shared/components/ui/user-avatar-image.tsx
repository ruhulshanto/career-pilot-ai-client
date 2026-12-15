"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getPublicImageUrl } from "@/shared/utils/image";

interface UserAvatarImageProps {
  src?: string | null;
  alt?: string;
  className?: string;
  fallback: ReactNode;
}

/**
 * Renders an avatar image resolved via getPublicImageUrl with an automatic
 * fallback when the image URL is missing or fails to load.
 */
export function UserAvatarImage({
  src,
  alt = "",
  className = "h-full w-full object-cover",
  fallback,
}: UserAvatarImageProps) {
  const resolvedSrc = getPublicImageUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || hasError) {
    return <>{fallback}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      onError={() => setHasError(true)}
    />
  );
}

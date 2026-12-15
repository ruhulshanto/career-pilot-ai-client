/**
 * Formats a relative image path or local upload URL into a full public URL
 * using the configured API base host.
 *
 * @param path The image path or URL (e.g., '/uploads/profile-photos/avatar.jpg')
 * @returns The absolute URL to the image, or null if no path is provided.
 */
export const getPublicImageUrl = (path: string | null | undefined): string | null => {
  if (!path || path.trim() === '') return null;

  const trimmed = path.trim();
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1';
  const host = apiBaseUrl.split('/api/v1')[0].replace(/\/$/, '');

  // Rewrite stale localhost upload URLs (e.g. saved under an older dev port) to the active API host
  const localUploadMatch = trimmed.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i
  );
  if (localUploadMatch) {
    return `${host}${localUploadMatch[1]}`;
  }

  // Keep external absolute URLs (e.g. Google OAuth avatar, Dicebear, CDN) as-is
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${host}${cleanPath}`;
};

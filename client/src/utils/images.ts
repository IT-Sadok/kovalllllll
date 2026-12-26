import type { Image, Product } from '../types';

export const thumbnailUrl = (url: string, width: number): string => {
  if (!URL.canParse(url)) return url;
  const parsed = new URL(url);
  if (parsed.hostname !== 'cdn.shopify.com') return url;
  parsed.searchParams.set('width', String(width));
  return parsed.href;
};

export const primaryImage = (product: Product): Image | undefined =>
  product.images?.find((image) => image.isPrimary) ?? product.images?.[0];

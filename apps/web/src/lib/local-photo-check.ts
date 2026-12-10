import { checkDimensions, imageHeaderDimensions } from './local-photo-editor';

/** A successful check means the browser decoded the image, not that restoration will succeed. */
export async function checkLocalPhoto(file: File) {
  // Bound the decode before asking the browser to allocate a full image.
  try {
    await imageHeaderDimensions(file);
  } catch (error) {
    throw new Error(error instanceof Error
      ? error.message.replace('local editing limit', 'local check limit')
      : 'The photo could not be read. Choose another JPG, PNG, or WebP.');
  }
  let url: string | undefined;
  let image: HTMLImageElement | undefined;
  let width: number;
  let height: number;
  try {
    url = URL.createObjectURL(file);
    image = new Image();
    image.src = url;
    await image.decode();
    width = image.naturalWidth;
    height = image.naturalHeight;
    if (!width || !height) throw new Error('Missing decoded dimensions');
  } catch {
    throw new Error('This browser could not decode the photo. It may be damaged; try exporting a new JPG or PNG copy.');
  } finally {
    image?.removeAttribute('src');
    if (url) URL.revokeObjectURL(url);
  }
  return checkDimensions({ width, height });
}

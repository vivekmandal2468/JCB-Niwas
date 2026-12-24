import { TICKET_PHOTO_BUCKET } from "@/lib/tickets";

const ALLOWED_INPUT_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_DIMENSION = 1400;

/**
 * Builds the public Supabase Storage URL for a stored ticket photo_path.
 */
export function getTicketPhotoUrl(photoPath) {
  if (!photoPath) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (!base) return null;
  return `${base}/storage/v1/object/public/${TICKET_PHOTO_BUCKET}/${photoPath}`;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read that image file."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses and resizes a photo in the browser using <canvas> before upload.
 * Keeps phone photos (~5-8 MB) down to ~150-300 KB so the Feed stays fast.
 */
export async function compressTicketPhoto(file) {
  if (!file) {
    throw new Error("Choose an image file first.");
  }

  if (file.type && !ALLOWED_INPUT_TYPES.has(file.type.toLowerCase())) {
    throw new Error("Only JPG, PNG, or WebP images are supported.");
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Image is too large (max 15 MB before compression).");
  }

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error("Invalid image dimensions.");
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(srcWidth, srcHeight));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser canvas is unavailable.");
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Prefer WebP for smaller size; fall back to JPEG if browser returns null/non-webp
  let blob = await canvasToBlob(canvas, "image/webp", 0.82);
  let extension = "webp";
  let contentType = "image/webp";

  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", 0.84);
    extension = "jpg";
    contentType = "image/jpeg";
  }

  if (!blob) {
    throw new Error("Could not compress image.");
  }

  if (blob.size > 5 * 1024 * 1024) {
    throw new Error("Compressed image still exceeds 5 MB. Pick a smaller photo.");
  }

  return {
    blob,
    extension,
    contentType,
    width: targetWidth,
    height: targetHeight,
  };
}

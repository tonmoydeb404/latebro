import { TLogo } from "./invoice-generator-model";

const MAX_W = 400;
const MAX_H = 200;
const MAX_FILE_BYTES = 3 * 1024 * 1024;

/** Reads an image file locally and returns a downscaled PNG data URL. */
export const processLogo = (file: File): Promise<TLogo> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Choose an image file (PNG, JPG, SVG, WebP)."));
    if (file.size > MAX_FILE_BYTES) return reject(new Error("Logo is larger than 3 MB. Use a smaller image."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That image could not be decoded."));
      img.onload = () => {
        const nw = img.naturalWidth || MAX_W;
        const nh = img.naturalHeight || MAX_H;
        const scale = Math.min(1, MAX_W / nw, MAX_H / nh);
        const width = Math.max(1, Math.round(nw * scale));
        const height = Math.max(1, Math.round(nh * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas is not available."));
        ctx.drawImage(img, 0, 0, width, height);
        resolve({ dataUrl: canvas.toDataURL("image/png"), width, height });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });

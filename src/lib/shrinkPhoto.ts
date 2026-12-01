import { MAX_PHOTO_BYTES } from "@/lib/quickBooking";

// A phone photo is several megabytes. It is redrawn smaller in the browser, so it uploads quickly on mobile data. Redrawing
// also leaves out the hidden details a camera stores in the file, such as where it was taken.
export async function shrinkPhoto(file: File): Promise<string | null> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    for (const [side, quality] of [[1280, 0.75], [1280, 0.6], [1024, 0.6], [800, 0.55]]) {
      const scale = Math.min(1, side / Math.max(picture.width, picture.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));
      const pen = canvas.getContext("2d");
      if (!pen) return null;
      pen.fillStyle = "#ffffff"; // a see-through picture would otherwise turn black as a JPEG
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", quality);
      if ((url.length - url.indexOf(",") - 1) * 0.75 <= MAX_PHOTO_BYTES) return url;
    }
    return null;
  } catch {
    return null;
  }
}

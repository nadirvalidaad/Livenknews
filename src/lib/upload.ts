import { supabase } from "./browser";
import { hasSmall, photoUrl, SMALL, smallPath } from "./media";

// नई photo private रहती है; publish पर public bucket में copy होती है।
const DRAFTS = "article-media-private";
const PUBLIC = "article-media-public";

/** Shrinks to max 1280px JPEG (chat apps skip large previews) and stamps the logo. Redrawing also removes camera metadata such as GPS location. */
async function compress(file: File, stamp: boolean, max = 1280) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const logo = new Image();
  logo.src = "/logo.webp";
  // A missing logo must never block a reporter's upload.
  if (stamp && await logo.decode().then(() => true, () => false)) {
    const width = Math.round(canvas.width * 0.22);
    const gap = Math.round(canvas.width * 0.02);
    context.drawImage(logo, canvas.width - width - gap, gap, width, (width * logo.height) / logo.width);
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read this photo."))), "image/jpeg", 0.8));
}

export async function uploadPhoto(userId: string, file: File, stamp = true, bucket = DRAFTS) {
  const blob = await compress(file, stamp);
  // "-v" in the name says a smaller copy for phones exists next to it.
  const path = `${userId}/${crypto.randomUUID()}-v.jpg`;
  // The name is never reused, so browsers may keep the file for a year.
  const options = { contentType: "image/jpeg", cacheControl: "31536000" };
  const storage = supabase().storage.from(bucket);
  const small = await storage.upload(smallPath(path), await compress(file, stamp, SMALL), options);
  if (small.error) throw small.error;
  const { error } = await storage.upload(path, blob, options);
  if (error) throw error;
  return { path, size: blob.size };
}

export type PhotoNote = { caption: string | null; credit_line: string | null };

export async function setArticlePhoto(articleId: string, userId: string, file: File, alt: string, note: PhotoNote) {
  const db = supabase();
  const { path, size } = await uploadPhoto(userId, file);
  const added = await db.from("article_media").insert({
    article_id: articleId, bucket_id: "article-media-public", object_path: path, media_type: "image",
    mime_type: "image/jpeg", file_size_bytes: size, alt_text: alt, ...note, is_featured: true, uploaded_by: userId,
  }).select("id").single();
  if (added.error) throw added.error;
  const old = await db.from("article_media").update({ is_featured: false }).eq("article_id", articleId).neq("id", added.data.id);
  if (old.error) throw old.error;
  return path;
}

/** Publish से पहले: कहानी की photos को public करता है। */
export async function releasePhotos(paths: string[]) {
  for (const path of new Set(paths.flatMap((p) => (hasSmall(p) ? [p, smallPath(p)] : [p])))) {
    const { error } = await supabase().storage.from(DRAFTS).copy(path, path, { destinationBucket: PUBLIC });
    // पहले से public हो तो copy विफल होती है; वह ठीक है।
    if (error && !(await fetch(photoUrl(path), { method: "HEAD", cache: "no-store" })).ok) throw new Error(`Photo publish नहीं हो सकी: ${error.message}`);
  }
}

/** Newsroom में: public पर न मिलने वाली draft photo को थोड़ी देर के signed link से दिखाता है। */
export function showDraftPhoto(event: Event) {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.src.startsWith(photoUrl(""))) return;
  const path = image.src.slice(photoUrl("").length).split("?")[0];
  void supabase().storage.from(DRAFTS).createSignedUrl(path, 3600).then(({ data }) => { if (data) image.src = data.signedUrl; });
}

import { supabase } from "./browser";

/** Shrinks to max 1280px JPEG (chat apps skip large previews) and stamps the logo. Redrawing also removes camera metadata such as GPS location. */
async function compress(file: File, stamp: boolean) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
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

export async function uploadPhoto(userId: string, file: File, stamp = true) {
  const blob = await compress(file, stamp);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase().storage.from("article-media-public").upload(path, blob, { contentType: "image/jpeg" });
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
}

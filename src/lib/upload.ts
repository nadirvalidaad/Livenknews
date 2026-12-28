import { supabase } from "./browser";

/** Shrinks to max 1600px JPEG. Redrawing also removes camera metadata such as GPS location. */
async function compress(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read this photo."))), "image/jpeg", 0.82));
}

export async function uploadPhoto(userId: string, file: File) {
  const blob = await compress(file);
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

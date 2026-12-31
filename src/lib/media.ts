export type Media = { object_path: string; alt_text: string | null; is_featured: boolean; caption?: string | null; credit_line?: string | null };

export const photoUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-media-public/${path}`;

export const featured = (media: Media[] | null | undefined) => media?.find((m) => m.is_featured) ?? null;

/** Width of the phone-sized copy. Photos uploaded before it existed have none. */
export const SMALL = 720;
export const hasSmall = (path: string) => path.endsWith("-v.jpg");
export const smallPath = (path: string) => path.replace(/-v\.jpg$/, "-v-s.jpg");
export const photoSet = (path: string) => (hasSmall(path) ? `${photoUrl(smallPath(path))} ${SMALL}w, ${photoUrl(path)} 1280w` : undefined);

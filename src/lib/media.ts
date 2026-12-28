export type Media = { object_path: string; alt_text: string | null; is_featured: boolean; caption?: string | null; credit_line?: string | null };

export const photoUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-media-public/${path}`;

export const featured = (media: Media[] | null | undefined) => media?.find((m) => m.is_featured) ?? null;

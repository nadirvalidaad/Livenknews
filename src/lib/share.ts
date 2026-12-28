/** Short address for sharing: /n/ plus the first 8 characters of the story id. */
export const shortPath = (id: string) => `/n/${id.slice(0, 8)}`;

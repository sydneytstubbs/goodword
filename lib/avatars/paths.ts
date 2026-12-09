// Profile photos (PRD F2.4) live in the public `avatars` bucket, each under
// its owner's folder: "<user id>/<random>.jpg".

export const AVATAR_BUCKET = "avatars";

const PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9_-]{1,64}\.jpg$/;

/** Whether `path` is a photo in this user's own folder. */
export function isOwnAvatarPath(path: string, userId: string): boolean {
  return PATH.test(path) && path.startsWith(`${userId}/`);
}

export function avatarUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${AVATAR_BUCKET}/${path}`;
}

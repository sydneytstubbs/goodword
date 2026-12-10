// Profile images (PRD F1): your photo (v1.8.0) and your cover photo
// (v1.10.0). Each lives in a public bucket under its owner's folder,
// "<user id>/<random>.jpg", and its path is kept on your profile.

export type ProfileImage = "avatar" | "cover";

export const PROFILE_IMAGES = {
  avatar: { bucket: "avatars", column: "avatar_path" },
  cover: { bucket: "covers", column: "cover_path" },
} as const satisfies Record<ProfileImage, { bucket: string; column: string }>;

const PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9_-]{1,64}\.jpg$/;

/** Whether `path` is an image in this user's own folder. */
export function isOwnImagePath(path: string, userId: string): boolean {
  return PATH.test(path) && path.startsWith(`${userId}/`);
}

export function profileImageUrl(kind: ProfileImage, path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PROFILE_IMAGES[kind].bucket}/${path}`;
}

import { supabase } from "@/lib/supabase";

const BUCKET = "device-pictures";

export const MAX_PICTURES = 5;
export const MAX_PICTURE_BYTES = 5 * 1024 * 1024; // 5 MB, the same limit as the bucket
export const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Checks the chosen files before uploading. Returns an error message, or "" if everything is fine.
export function checkPictures(files: File[]): string {
  if (files.length > MAX_PICTURES) return `You can add at most ${MAX_PICTURES} pictures.`;
  for (const f of files) {
    if (!PICTURE_TYPES.includes(f.type)) return `${f.name} is not a JPG, PNG or WebP picture.`;
    if (f.size > MAX_PICTURE_BYTES) return `${f.name} is bigger than 5 MB.`;
  }
  return "";
}

// Uploads the pictures into the device's folder: "<device id>/<random name>.jpg".
// Returns the paths of the uploaded files, to save on the device.
export async function uploadDevicePictures(deviceId: string, files: File[]): Promise<string[]> {
  const paths: string[] = [];

  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${deviceId}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (error) {
      await removeDevicePictures(paths); // do not leave half of the pictures behind
      throw error;
    }
    paths.push(path);
  }

  return paths;
}

export async function removeDevicePictures(paths: string[]) {
  if (paths.length === 0) return;
  await supabase.storage.from(BUCKET).remove(paths);
}

// The bucket is private, so pictures are shown through temporary links that work for one hour.
export async function getPictureUrls(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
  if (error) throw error;
  return (data ?? []).map((d) => d.signedUrl).filter((url): url is string => Boolean(url));
}

// The pictures of one device. RLS only returns the device if I am its client or engineer.
export async function getDevicePictureUrls(deviceId: string): Promise<string[]> {
  const { data, error } = await supabase.from("devices").select("picture_paths").eq("id", deviceId).maybeSingle();
  if (error) throw error;
  return getPictureUrls((data?.picture_paths as string[] | undefined) ?? []);
}

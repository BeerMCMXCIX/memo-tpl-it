import "server-only";

export const MEMO_IMAGE_LIMIT = 4 * 1024 * 1024;
const bucket = "memo-images";
const pathPattern = /^memos\/[a-f0-9-]{36}\.(png|jpg|webp)$/;

export class MemoImageError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

async function storageRequest(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (
    !url?.startsWith("https://") ||
    !key ||
    key.startsWith("sb_publishable_")
  ) {
    throw new MemoImageError("กรุณาตั้งค่า Supabase Storage ฝั่ง server", 503);
  }
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (key.startsWith("eyJ")) headers.set("Authorization", `Bearer ${key}`);
  return fetch(`${url}/storage/v1${path}`, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
}

function objectPath(path: string) {
  if (!pathPattern.test(path)) throw new MemoImageError("ไม่พบรูป", 404);
  return `${bucket}/${path}`;
}

export async function validateMemoImage(file: File) {
  if (!file.size || file.size > MEMO_IMAGE_LIMIT) {
    throw new MemoImageError(
      "รูปต้องมีขนาดไม่เกิน 4 MB และไม่เป็นไฟล์ว่าง",
      413,
    );
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (value, index) => bytes[index] === value,
  );
  const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp =
    bytes.length === 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (file.type === "image/png" && png) return "png";
  if (file.type === "image/jpeg" && jpg) return "jpg";
  if (file.type === "image/webp" && webp) return "webp";
  throw new MemoImageError(
    "รองรับเฉพาะไฟล์ JPG, PNG และ WebP ที่มีเนื้อหาตรงกับชนิดไฟล์",
  );
}

export async function uploadMemoImage(path: string, file: File) {
  const response = await storageRequest(`/object/${objectPath(path)}`, {
    method: "POST",
    headers: { "Content-Type": file.type, "x-upsert": "false" },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) {
    throw new MemoImageError(
      `อัปโหลดไม่สำเร็จ (HTTP ${response.status}) กรุณาตรวจ bucket memo-images และสิทธิ์ Storage`,
      502,
    );
  }
}

export async function deleteMemoImages(paths: string[]) {
  paths.forEach(objectPath);
  const response = await storageRequest(`/object/${bucket}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: paths }),
  });
  if (!response.ok) throw new Error("Memo image cleanup failed");
}

export async function downloadMemoImage(path: string) {
  const response = await storageRequest(
    `/object/authenticated/${objectPath(path)}`,
  );
  if (!response.ok)
    throw new MemoImageError("โหลดรูปจาก Storage ไม่สำเร็จ", 502);
  return response;
}

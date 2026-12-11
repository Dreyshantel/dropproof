// SHA-256 of a file, computed locally with the browser's Web Crypto API.
// The file never leaves the user's computer to be hashed.
export async function sha256File(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const MAX_HASH_BYTES = 1024 * 1024 * 1024; // 1 GB: beyond this, browsers may run out of memory

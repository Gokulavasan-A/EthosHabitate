import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/jpg"]);

// Path segments (project ids, filenames) come straight from the URL and are
// used to build filesystem paths — restrict them to a safe charset so a
// value like `..%2F..%2Fsecret` can't escape the uploads directory.
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

export function isSafePathSegment(segment: string): boolean {
  return SAFE_SEGMENT.test(segment);
}

/** Resolves `segments` under `root` and throws if the result would escape `root`. */
function resolveWithinRoot(root: string, ...segments: string[]): string {
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, ...segments);
  if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
    throw new Error("Invalid path");
  }
  return resolved;
}

export function isAllowedImage(mimetype: string): boolean {
  return ALLOWED_MIME.has(mimetype);
}

export async function convertAndSaveWebp(
  input: Buffer | string,
  projectId: string,
  uploadsRoot: string,
): Promise<string> {
  if (!isSafePathSegment(projectId)) {
    throw new Error("Invalid project id");
  }

  const dir = resolveWithinRoot(uploadsRoot, projectId);
  await fs.mkdir(dir, { recursive: true });

  const filename = `${crypto.randomUUID()}.webp`;
  const outputPath = path.join(dir, filename);

  await sharp(input)
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outputPath);

  return `/uploads/projects/${projectId}/${filename}`;
}

export async function deleteImageFile(
  projectId: string,
  filename: string,
  uploadsRoot: string,
): Promise<void> {
  if (!isSafePathSegment(projectId) || !isSafePathSegment(filename)) return;

  let filePath: string;
  try {
    filePath = resolveWithinRoot(uploadsRoot, projectId, filename);
  } catch {
    return;
  }

  try {
    await fs.unlink(filePath);
  } catch {
    // file may already be gone
  }
}

export async function deleteProjectUploads(
  projectId: string,
  uploadsRoot: string,
): Promise<void> {
  if (!isSafePathSegment(projectId)) return;

  const dir = resolveWithinRoot(uploadsRoot, projectId);
  try {
    await fs.rm(dir, { recursive: true, force: true });
  } catch {
    // directory may not exist
  }
}

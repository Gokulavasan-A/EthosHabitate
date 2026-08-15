import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type {
  GalleryBlock,
  Project,
  ProjectInput,
  TextAlign,
  TextSize,
} from "./types.js";
import { MAX_PROJECTS, MAX_IMAGES_PER_PROJECT } from "./types.js";
import { isValidCategory } from "./categories.js";
import { SEED_PROJECTS } from "./seed.js";

const DATA_DIR = path.resolve("server/data");
const DATA_FILE = path.join(DATA_DIR, "projects.json");

type TextBlockInput = {
  type: "text";
  heading?: string;
  content: string;
  align?: string;
  size?: string;
};

type GalleryInputBlock =
  | { type: "image"; url?: string; fileIndex?: number }
  | TextBlockInput;

const TEXT_ALIGNS: TextAlign[] = ["left", "center", "right"];
const TEXT_SIZES: TextSize[] = ["sm", "md", "lg"];

/**
 * Trims a text block, drops an all-whitespace heading rather than storing it,
 * and keeps align/size to the known values so a hand-rolled request can't put
 * arbitrary strings into a class name on the public site.
 */
function textBlock(input: Partial<TextBlockInput>): GalleryBlock {
  const heading = String(input.heading ?? "").trim();
  const align = TEXT_ALIGNS.find((a) => a === input.align);
  const size = TEXT_SIZES.find((s) => s === input.size);

  return {
    type: "text",
    ...(heading ? { heading } : {}),
    content: String(input.content ?? "").trim(),
    ...(align && align !== "left" ? { align } : {}),
    ...(size && size !== "md" ? { size } : {}),
  };
}

/**
 * Last path segment of an image URL, ignoring any query string — the same
 * derivation the admin client uses when it builds the delete request.
 *
 * Matching on this rather than `url.endsWith("/" + filename)` is what makes
 * removal work for URLs that carry a query (the seeded
 * `…/photo-abc?w=1400&q=80` images): the raw suffix check matched nothing,
 * so the delete silently removed nothing and returned success.
 */
function urlFilename(url: string): string {
  const withoutQueryOrHash = url.split(/[?#]/)[0] ?? "";
  return withoutQueryOrHash.split("/").pop() ?? "";
}

function galleryFromImages(images: { url: string }[]): GalleryBlock[] {
  return images.map((img) => ({ type: "image" as const, url: img.url }));
}

function imagesFromGallery(gallery: GalleryBlock[]): { url: string }[] {
  return gallery
    .filter((b): b is { type: "image"; url: string } => b.type === "image")
    .map((b) => ({ url: b.url }));
}

export function normalizeProject(project: Project): Project {
  if (!project.gallery?.length) {
    project.gallery = galleryFromImages(project.images ?? []);
  }
  if (!project.images?.length) {
    project.images = imagesFromGallery(project.gallery);
  }
  if (!project.coverImage) {
    const firstImage = project.gallery.find(
      (b): b is { type: "image"; url: string } => b.type === "image",
    );
    project.coverImage = firstImage?.url ?? "";
  }
  return project;
}

function parseGalleryInput(
  raw: unknown,
  imageUrls: string[],
): GalleryBlock[] {
  if (!raw) {
    return galleryFromImages(imageUrls.map((url) => ({ url })));
  }

  let parsed: GalleryInputBlock[];
  if (typeof raw === "string") {
    parsed = JSON.parse(raw) as GalleryInputBlock[];
  } else if (Array.isArray(raw)) {
    parsed = raw as GalleryInputBlock[];
  } else {
    throw new Error("Invalid gallery format");
  }

  const gallery: GalleryBlock[] = [];
  for (const block of parsed) {
    if (block.type === "text") {
      gallery.push(textBlock(block));
    } else if (block.type === "image") {
      if (block.url) {
        gallery.push({ type: "image", url: block.url });
      } else if (typeof block.fileIndex === "number") {
        const url = imageUrls[block.fileIndex];
        if (!url) throw new Error("Invalid gallery image reference");
        gallery.push({ type: "image", url });
      } else {
        throw new Error("Image block requires url or fileIndex");
      }
    }
  }

  const imageCount = gallery.filter((b) => b.type === "image").length;
  if (imageCount === 0) throw new Error("At least one image is required in gallery");
  if (imageCount > MAX_IMAGES_PER_PROJECT) {
    throw new Error(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project`);
  }

  return gallery;
}

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    const seeded = SEED_PROJECTS.map((p) =>
      normalizeProject({ ...p, gallery: galleryFromImages(p.images) }),
    );
    await fs.writeFile(DATA_FILE, JSON.stringify(seeded, null, 2));
  }
}

export async function readProjects(): Promise<Project[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const projects = JSON.parse(raw) as Project[];
  return Array.isArray(projects) ? projects.map(normalizeProject) : [];
}

export async function writeProjects(projects: Project[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(projects.map(normalizeProject), null, 2),
  );
}

export async function getPublishedProjects(): Promise<Project[]> {
  const projects = await readProjects();
  return projects.filter((p) => p.status === "published");
}

export async function getAllProjects(): Promise<Project[]> {
  return readProjects();
}

export async function getProjectById(id: string): Promise<Project | undefined> {
  const projects = await readProjects();
  return projects.find((p) => p._id === id);
}

function parseProjectInput(body: Record<string, unknown>): ProjectInput {
  const category = String(body.category ?? "").trim();
  if (!category) {
    throw new Error("Category is required");
  }

  const yearRaw = body.year;
  const areaRaw = body.area;

  return {
    title: String(body.title ?? "").trim(),
    category,
    location: String(body.location ?? "").trim(),
    year: yearRaw ? Number(yearRaw) : undefined,
    area: areaRaw ? Number(areaRaw) : undefined,
    shortDescription: String(body.shortDescription ?? "").trim(),
    description: String(body.description ?? "").trim(),
    status: body.status === "draft" ? "draft" : "published",
    layout: body.layout === "reversed" ? "reversed" : "default",
  };
}

async function validateCategoryInput(category: string): Promise<void> {
  if (!(await isValidCategory(category))) {
    throw new Error("Invalid category");
  }
}

function coverFromGallery(
  gallery: GalleryBlock[],
  coverIndex: number,
): string {
  const imageBlocks = gallery.filter(
    (b): b is { type: "image"; url: string } => b.type === "image",
  );
  const idx = Math.min(Math.max(coverIndex, 0), imageBlocks.length - 1);
  return imageBlocks[idx]?.url ?? imageBlocks[0]?.url ?? "";
}

export async function createProject(
  body: Record<string, unknown>,
  imageUrls: string[],
  coverIndex = 0,
  projectId?: string,
): Promise<Project> {
  const input = parseProjectInput(body);
  await validateCategoryInput(input.category);

  const projects = await readProjects();
  if (projects.length >= MAX_PROJECTS) {
    throw new Error(`Maximum of ${MAX_PROJECTS} projects allowed`);
  }

  if (!input.title || !input.location) {
    throw new Error("Title and location are required");
  }

  const gallery = parseGalleryInput(body.gallery, imageUrls);
  const images = imagesFromGallery(gallery);

  const project: Project = normalizeProject({
    _id: projectId ?? crypto.randomUUID(),
    ...input,
    coverImage: coverFromGallery(gallery, coverIndex),
    images,
    gallery,
  });

  projects.unshift(project);
  await writeProjects(projects);
  return project;
}

export async function updateProject(
  id: string,
  body: Record<string, unknown>,
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const input = parseProjectInput(body);
  await validateCategoryInput(input.category);
  const existing = projects[index]!;

  const updated: Project = {
    ...existing,
    ...input,
  };

  projects[index] = updated;
  await writeProjects(projects);
  return updated;
}

export async function deleteProject(id: string): Promise<Project | undefined> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) return undefined;

  const [removed] = projects.splice(index, 1);
  await writeProjects(projects);
  return removed;
}

export async function addProjectImages(
  id: string,
  imageUrls: string[],
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const project = projects[index]!;
  const currentCount = project.images.length;
  if (currentCount + imageUrls.length > MAX_IMAGES_PER_PROJECT) {
    throw new Error(
      `Maximum of ${MAX_IMAGES_PER_PROJECT} images per project (${currentCount} already added)`,
    );
  }
  const newBlocks = imageUrls.map((url) => ({ type: "image" as const, url }));
  project.gallery = [...project.gallery, ...newBlocks];
  project.images = imagesFromGallery(project.gallery);

  if (!project.coverImage && project.images[0]) {
    project.coverImage = project.images[0].url;
  }

  projects[index] = normalizeProject(project);
  await writeProjects(projects);
  return projects[index]!;
}

export async function removeProjectImage(
  id: string,
  filename: string,
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const project = projects[index]!;
  const imageUrl = `/uploads/projects/${id}/${filename}`;
  const before = project.gallery.length;
  project.gallery = project.gallery.filter(
    (b) => !(b.type === "image" && urlFilename(b.url) === filename),
  );

  // Surface a miss instead of reporting success for a delete that removed
  // nothing — that silent no-op is what made "Remove" look broken.
  if (project.gallery.length === before) {
    throw new Error("Image not found in this project");
  }

  project.images = imagesFromGallery(project.gallery);

  if (
    project.coverImage === imageUrl ||
    urlFilename(project.coverImage) === filename
  ) {
    project.coverImage = project.images[0]?.url ?? "";
  }

  const imageCount = project.gallery.filter((b) => b.type === "image").length;
  if (imageCount === 0) {
    throw new Error("Cannot remove the last image");
  }

  projects[index] = normalizeProject(project);
  await writeProjects(projects);
  return projects[index]!;
}

export async function setCoverImage(
  id: string,
  coverUrl: string,
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const project = projects[index]!;
  if (!project.images.some((img) => img.url === coverUrl)) {
    throw new Error("Cover image must be one of the project images");
  }

  project.coverImage = coverUrl;
  projects[index] = project;
  await writeProjects(projects);
  return project;
}

export async function reorderProjectImages(
  id: string,
  order: string[],
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const project = projects[index]!;
  const imageMap = new Map(project.images.map((img) => [img.url, img]));
  const reordered = order
    .map((url) => imageMap.get(url))
    .filter((img): img is { url: string } => Boolean(img));

  if (reordered.length !== project.images.length) {
    throw new Error("Invalid image order");
  }

  project.images = reordered;
  project.gallery = project.gallery.map((block) => {
    if (block.type === "image") {
      const match = reordered.find((img) => img.url === block.url);
      return match ? { type: "image" as const, url: match.url } : block;
    }
    return block;
  });

  if (!reordered.some((img) => img.url === project.coverImage)) {
    project.coverImage = reordered[0]?.url ?? "";
  }

  projects[index] = normalizeProject(project);
  await writeProjects(projects);
  return projects[index]!;
}

export async function updateProjectGallery(
  id: string,
  gallery: GalleryBlock[],
  coverUrl?: string,
): Promise<Project> {
  const projects = await readProjects();
  const index = projects.findIndex((p) => p._id === id);
  if (index === -1) throw new Error("Project not found");

  const imageCount = gallery.filter((b) => b.type === "image").length;
  if (imageCount === 0) throw new Error("At least one image is required");
  if (imageCount > MAX_IMAGES_PER_PROJECT) {
    throw new Error(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project`);
  }

  // Trim text blocks on the way in so headings are stored the same way the
  // create path stores them, whatever the client sent.
  const cleaned = gallery.map((block) =>
    block.type === "text" ? textBlock(block) : block,
  );

  const project = projects[index]!;
  project.gallery = cleaned;
  project.images = imagesFromGallery(cleaned);

  if (coverUrl && project.images.some((img) => img.url === coverUrl)) {
    project.coverImage = coverUrl;
  } else if (!project.images.some((img) => img.url === project.coverImage)) {
    project.coverImage = project.images[0]?.url ?? "";
  }

  projects[index] = normalizeProject(project);
  await writeProjects(projects);
  return projects[index]!;
}

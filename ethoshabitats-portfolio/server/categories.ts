import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { readProjects, writeProjects } from "./projects.js";
import {
  DEFAULT_CATEGORY_ICON_ID,
  isValidIconId,
  resolveIconId,
} from "./categoryIcons.js";

export const MAX_CATEGORIES = 10;

export interface CategoryItem {
  _id: string;
  name: string;
  order: number;
  iconId: string;
}

const DATA_DIR = path.resolve("server/data");
const DATA_FILE = path.join(DATA_DIR, "categories.json");

const SEED_CATEGORIES: CategoryItem[] = [
  { _id: "1", name: "Residential", order: 0, iconId: "home" },
  { _id: "2", name: "Commercial", order: 1, iconId: "building" },
  { _id: "3", name: "Interior", order: 2, iconId: "interior" },
  { _id: "4", name: "Landscape", order: 3, iconId: "landscape" },
];

function normalizeCategory(cat: CategoryItem): CategoryItem {
  return {
    ...cat,
    iconId: resolveIconId(cat.iconId, cat.name),
  };
}

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(SEED_CATEGORIES, null, 2));
  }
}

export async function readCategories(): Promise<CategoryItem[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const categories = JSON.parse(raw) as CategoryItem[];
  return Array.isArray(categories)
    ? categories.map(normalizeCategory).sort((a, b) => a.order - b.order)
    : [];
}

async function writeCategories(categories: CategoryItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(categories, null, 2));
}

export async function getCategoryNames(): Promise<string[]> {
  const categories = await readCategories();
  return categories.map((c) => c.name);
}

export async function isValidCategory(name: string): Promise<boolean> {
  const names = await getCategoryNames();
  return names.includes(name);
}

// `iconId` is annotated rather than inferred from the default. Inferred, it
// narrowed to CategoryIconId and no caller could pass the raw string off a
// request body — even though the `isValidIconId` guard below is exactly what
// makes an arbitrary string safe to accept here.
export async function createCategory(
  name: string,
  iconId: string = DEFAULT_CATEGORY_ICON_ID,
): Promise<CategoryItem> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Category name is required");
  if (!isValidIconId(iconId)) throw new Error("Invalid icon");

  const categories = await readCategories();
  if (categories.length >= MAX_CATEGORIES) {
    throw new Error(`Maximum of ${MAX_CATEGORIES} categories allowed`);
  }
  if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error("Category already exists");
  }

  const item: CategoryItem = {
    _id: crypto.randomUUID(),
    name: trimmed,
    order: categories.length,
    iconId,
  };

  categories.push(item);
  await writeCategories(categories);
  return item;
}

export async function updateCategory(
  id: string,
  name: string,
  iconId?: string,
): Promise<CategoryItem> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Category name is required");
  if (iconId && !isValidIconId(iconId)) throw new Error("Invalid icon");

  const categories = await readCategories();
  const index = categories.findIndex((c) => c._id === id);
  if (index === -1) throw new Error("Category not found");

  const existing = categories[index]!;
  if (
    categories.some(
      (c) => c._id !== id && c.name.toLowerCase() === trimmed.toLowerCase(),
    )
  ) {
    throw new Error("Category already exists");
  }

  const oldName = existing.name;
  categories[index] = {
    ...existing,
    name: trimmed,
    iconId: iconId ? iconId : existing.iconId,
  };
  await writeCategories(categories);

  if (oldName !== trimmed) {
    const projects = await readProjects();
    let changed = false;
    for (const project of projects) {
      if (project.category === oldName) {
        project.category = trimmed;
        changed = true;
      }
    }
    if (changed) await writeProjects(projects);
  }

  return categories[index]!;
}

export async function deleteCategory(id: string): Promise<void> {
  const categories = await readCategories();
  const index = categories.findIndex((c) => c._id === id);
  if (index === -1) throw new Error("Category not found");

  const category = categories[index]!;
  const projects = await readProjects();
  if (projects.some((p) => p.category === category.name)) {
    throw new Error("Cannot delete category that is used by projects");
  }

  categories.splice(index, 1);
  categories.forEach((c, i) => {
    c.order = i;
  });
  await writeCategories(categories);
}

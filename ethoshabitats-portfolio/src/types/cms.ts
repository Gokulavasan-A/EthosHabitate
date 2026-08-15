export interface CategoryItem {
  _id: string;
  name: string;
  order: number;
  iconId: string;
}

export interface ProjectImage {
  url: string;
}

export type TextAlign = "left" | "center" | "right";
export type TextSize = "sm" | "md" | "lg";

export type GalleryBlock =
  | { type: "image"; url: string }
  /**
   * Everything but `content` is optional — blocks saved before these existed
   * have none, and fall back to no heading / left / medium.
   *
   * `content` carries light markup: `**bold**`, `__underline__`, and `- ` at
   * the start of a line for a bullet. See `RichText`.
   */
  | {
      type: "text";
      heading?: string;
      content: string;
      align?: TextAlign;
      size?: TextSize;
    };

export interface Project {
  _id: string;
  title: string;
  category: string;
  location: string;
  year?: number;
  area?: number;
  shortDescription: string;
  description: string;
  images: ProjectImage[];
  gallery: GalleryBlock[];
  coverImage: string;
  status: "published" | "draft";
  layout?: "default" | "reversed";
}

export const MAX_PROJECTS = 25;
export const MAX_IMAGES_PER_PROJECT = 10;

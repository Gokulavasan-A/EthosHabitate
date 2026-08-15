export interface ProjectImage {
  url: string;
}

export type GalleryBlock =
  | { type: "image"; url: string }
  | { type: "text"; content: string };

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

export interface ProjectInput {
  title: string;
  category: string;
  location: string;
  year?: number;
  area?: number;
  shortDescription: string;
  description: string;
  status: "published" | "draft";
  layout?: "default" | "reversed";
}

export const MAX_PROJECTS = 25;
export const MAX_IMAGES_PER_PROJECT = 10;

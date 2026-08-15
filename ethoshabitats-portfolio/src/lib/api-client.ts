import type { Project, CategoryItem, GalleryBlock } from "@/types/cms";

const TOKEN_KEY = "admin_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(TOKEN_KEY);
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

async function adminFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...options, headers });
}

export async function login(password: string): Promise<void> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await parseJson<{ token: string }>(res);
  setToken(data.token);
}

export async function logout(): Promise<void> {
  const token = getToken();
  if (token) {
    await adminFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  }
  clearToken();
}

export async function getProjects(): Promise<Project[]> {
  const res = await fetch("/api/projects");
  return parseJson<Project[]>(res);
}

export async function getAdminProjects(): Promise<Project[]> {
  const res = await adminFetch("/api/admin/projects");
  return parseJson<Project[]>(res);
}

export async function createProject(formData: FormData): Promise<Project> {
  const res = await adminFetch("/api/admin/projects", {
    method: "POST",
    body: formData,
  });
  return parseJson<Project>(res);
}

export async function updateProject(
  id: string,
  data: Record<string, unknown>,
): Promise<Project> {
  const res = await adminFetch(`/api/admin/projects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return parseJson<Project>(res);
}

export async function deleteProject(id: string): Promise<void> {
  const res = await adminFetch(`/api/admin/projects/${id}`, {
    method: "DELETE",
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function addProjectImages(
  id: string,
  files: File[],
): Promise<Project> {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));
  const res = await adminFetch(`/api/admin/projects/${id}/images`, {
    method: "POST",
    body: formData,
  });
  return parseJson<Project>(res);
}

export async function deleteProjectImage(
  projectId: string,
  filename: string,
): Promise<Project> {
  const res = await adminFetch(
    `/api/admin/projects/${projectId}/images/${filename}`,
    { method: "DELETE" },
  );
  return parseJson<Project>(res);
}

export async function setCoverImage(
  projectId: string,
  coverUrl: string,
): Promise<Project> {
  const res = await adminFetch(`/api/admin/projects/${projectId}/cover`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ coverUrl }),
  });
  return parseJson<Project>(res);
}

export function imageFilename(url: string): string {
  const withoutQueryOrHash = url.split(/[?#]/)[0] ?? "";
  return withoutQueryOrHash.split("/").pop() ?? "";
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  message: string;
}): Promise<void> {
  const res = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function getCategories(): Promise<CategoryItem[]> {
  const res = await fetch("/api/categories");
  return parseJson<CategoryItem[]>(res);
}

export async function getAdminCategories(): Promise<CategoryItem[]> {
  const res = await adminFetch("/api/admin/categories");
  return parseJson<CategoryItem[]>(res);
}

export async function createCategory(
  name: string,
  iconId?: string,
): Promise<CategoryItem> {
  const res = await adminFetch("/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, iconId }),
  });
  return parseJson<CategoryItem>(res);
}

export async function updateCategory(
  id: string,
  name: string,
  iconId?: string,
): Promise<CategoryItem> {
  const res = await adminFetch(`/api/admin/categories/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, iconId }),
  });
  return parseJson<CategoryItem>(res);
}

export async function updateProjectGallery(
  projectId: string,
  gallery: GalleryBlock[],
  coverUrl?: string,
): Promise<Project> {
  const res = await adminFetch(`/api/admin/projects/${projectId}/gallery`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gallery, coverUrl }),
  });
  return parseJson<Project>(res);
}

export async function reorderProjectImages(
  projectId: string,
  order: string[],
): Promise<Project> {
  const res = await adminFetch(`/api/admin/projects/${projectId}/images/reorder`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order }),
  });
  return parseJson<Project>(res);
}

export async function deleteCategory(id: string): Promise<void> {
  const res = await adminFetch(`/api/admin/categories/${id}`, {
    method: "DELETE",
  });
  await parseJson<{ ok: boolean }>(res);
}

import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { login, logout, requireAuth, checkRateLimit, resetRateLimit } from "./auth.js";
import {
  convertAndSaveWebp,
  deleteImageFile,
  deleteProjectUploads,
  isAllowedImage,
  isSafePathSegment,
} from "./image.js";
import {
  addProjectImages,
  createProject,
  deleteProject,
  getAllProjects,
  getPublishedProjects,
  removeProjectImage,
  reorderProjectImages,
  setCoverImage,
  updateProject,
  updateProjectGallery,
} from "./projects.js";
import {
  createCategory,
  deleteCategory,
  readCategories,
  updateCategory,
} from "./categories.js";
import { createMessage } from "./messages.js";
import type { GalleryBlock } from "./types.js";
import { MAX_IMAGES_PER_PROJECT } from "./types.js";

const PORT = Number(process.env.PORT) || 3001;
const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const UPLOADS_ROOT = path.join(PUBLIC_DIR, "uploads", "projects");

// Files land on disk (a tmp dir) as they're uploaded rather than being held
// as in-memory buffers — a handful of concurrent max-size multi-file
// requests can otherwise pin hundreds of MB of RAM in the API process.
const upload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (_req, _file, cb) => cb(null, `${crypto.randomUUID()}.tmp`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (isAllowedImage(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PNG and JPEG images are allowed"));
    }
  },
});

/**
 * Reads a single-segment path parameter.
 *
 * Multer's middleware is typed against Express's catch-all params dictionary,
 * where a value may be `string[]`, and that widens `req.params` for the whole
 * handler chain of the one route that uploads to an existing project. Only
 * wildcard patterns ever produce an array and every route here uses plain
 * `:name` segments, so this collapses the type back to what the router can
 * actually deliver.
 */
function routeParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function cleanupTempFiles(files: Express.Multer.File[] | undefined): Promise<void> {
  if (!files?.length) return;
  await Promise.all(files.map((file) => fs.unlink(file.path).catch(() => undefined)));
}

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin(origin, callback) {
      // Same-origin requests (curl, server-to-server, some browser navigations)
      // arrive with no Origin header — allow those through; only cross-origin
      // browser requests are subject to the allowlist.
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use("/uploads", express.static(path.join(PUBLIC_DIR, "uploads")));

function handleMulterError(
  err: unknown,
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }
  if (err instanceof Error) {
    res.status(400).json({ error: err.message });
    return;
  }
  next(err);
}

// ── Auth ──────────────────────────────────────────────────────────────────────

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

app.post("/api/auth/login", (req, res) => {
  const rateLimitKey = `login:${req.ip}`;
  try {
    if (!checkRateLimit(rateLimitKey, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS)) {
      res.status(429).json({ error: "Too many attempts. Try again later." });
      return;
    }

    const { password } = req.body as { password?: string };
    if (!password) {
      res.status(400).json({ error: "Password is required" });
      return;
    }

    const token = login(password);
    if (!token) {
      res.status(401).json({ error: "Invalid password" });
      return;
    }

    resetRateLimit(rateLimitKey);
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post("/api/auth/logout", requireAuth, (req, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    logout(header.slice(7));
  }
  res.json({ ok: true });
});

// ── Public categories ─────────────────────────────────────────────────────────

app.get("/api/categories", async (_req, res) => {
  try {
    const categories = await readCategories();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Admin categories ──────────────────────────────────────────────────────────

app.get("/api/admin/categories", requireAuth, async (_req, res) => {
  try {
    const categories = await readCategories();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post("/api/admin/categories", requireAuth, async (req, res) => {
  try {
    const { name, iconId } = req.body as { name?: string; iconId?: string };
    if (!name) {
      res.status(400).json({ error: "Name is required" });
      return;
    }
    const category = await createCategory(name, iconId);
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.put("/api/admin/categories/:id", requireAuth, async (req, res) => {
  try {
    const { name, iconId } = req.body as { name?: string; iconId?: string };
    if (!name) {
      res.status(400).json({ error: "Name is required" });
      return;
    }
    const category = await updateCategory(req.params.id, name, iconId);
    res.json(category);
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Category not found" ? 404 : 400).json({ error: message });
  }
});

app.delete("/api/admin/categories/:id", requireAuth, async (req, res) => {
  try {
    await deleteCategory(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Category not found" ? 404 : 400).json({ error: message });
  }
});

// ── Public projects ───────────────────────────────────────────────────────────

app.get("/api/projects", async (_req, res) => {
  try {
    const projects = await getPublishedProjects();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ── Admin projects ────────────────────────────────────────────────────────────

app.get("/api/admin/projects", requireAuth, async (_req, res) => {
  try {
    const projects = await getAllProjects();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post(
  "/api/admin/projects",
  requireAuth,
  upload.array("images", MAX_IMAGES_PER_PROJECT),
  async (req, res) => {
    const projectId = crypto.randomUUID();
    const files = req.files as Express.Multer.File[] | undefined;
    try {
      if (!files?.length) {
        res.status(400).json({ error: "At least one image is required" });
        return;
      }
      if (files.length > MAX_IMAGES_PER_PROJECT) {
        res.status(400).json({ error: `Maximum of ${MAX_IMAGES_PER_PROJECT} images per project` });
        return;
      }

      const imageUrls: string[] = [];

      for (const file of files) {
        const url = await convertAndSaveWebp(file.path, projectId, UPLOADS_ROOT);
        imageUrls.push(url);
      }

      const coverIndex = Number(req.body.coverIndex ?? 0);
      const project = await createProject(req.body, imageUrls, coverIndex, projectId);

      res.status(201).json(project);
    } catch (err) {
      await deleteProjectUploads(projectId, UPLOADS_ROOT).catch(() => undefined);
      res.status(400).json({ error: (err as Error).message });
    } finally {
      await cleanupTempFiles(files);
    }
  },
);

app.put("/api/admin/projects/:id", requireAuth, async (req, res) => {
  try {
    const project = await updateProject(req.params.id, req.body);
    res.json(project);
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Project not found" ? 404 : 400).json({ error: message });
  }
});

app.delete("/api/admin/projects/:id", requireAuth, async (req, res) => {
  try {
    const removed = await deleteProject(req.params.id);
    if (!removed) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    await deleteProjectUploads(req.params.id, UPLOADS_ROOT);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post(
  "/api/admin/projects/:id/images",
  requireAuth,
  upload.array("images", MAX_IMAGES_PER_PROJECT),
  async (req, res) => {
    const files = req.files as Express.Multer.File[] | undefined;
    const projectId = routeParam(req.params.id);
    try {
      if (!isSafePathSegment(projectId)) {
        res.status(400).json({ error: "Invalid project id" });
        return;
      }
      if (!files?.length) {
        res.status(400).json({ error: "At least one image is required" });
        return;
      }

      const imageUrls: string[] = [];
      for (const file of files) {
        const url = await convertAndSaveWebp(
          file.path,
          projectId,
          UPLOADS_ROOT,
        );
        imageUrls.push(url);
      }

      const project = await addProjectImages(projectId, imageUrls);
      res.json(project);
    } catch (err) {
      const message = (err as Error).message;
      res.status(message === "Project not found" ? 404 : 400).json({ error: message });
    } finally {
      await cleanupTempFiles(files);
    }
  },
);

app.delete(
  "/api/admin/projects/:id/images/:filename",
  requireAuth,
  async (req, res) => {
    try {
      if (!isSafePathSegment(req.params.id) || !isSafePathSegment(req.params.filename)) {
        res.status(400).json({ error: "Invalid project id or filename" });
        return;
      }

      const project = await removeProjectImage(req.params.id, req.params.filename);
      await deleteImageFile(req.params.id, req.params.filename, UPLOADS_ROOT);
      res.json(project);
    } catch (err) {
      const message = (err as Error).message;
      res.status(message === "Project not found" ? 404 : 400).json({ error: message });
    }
  },
);

app.patch("/api/admin/projects/:id/cover", requireAuth, async (req, res) => {
  try {
    const { coverUrl } = req.body as { coverUrl?: string };
    if (!coverUrl) {
      res.status(400).json({ error: "coverUrl is required" });
      return;
    }

    const project = await setCoverImage(req.params.id, coverUrl);
    res.json(project);
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Project not found" ? 404 : 400).json({ error: message });
  }
});

app.patch("/api/admin/projects/:id/images/reorder", requireAuth, async (req, res) => {
  try {
    const { order } = req.body as { order?: string[] };
    if (!order?.length) {
      res.status(400).json({ error: "order array is required" });
      return;
    }

    const project = await reorderProjectImages(req.params.id, order);
    res.json(project);
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Project not found" ? 404 : 400).json({ error: message });
  }
});

app.patch("/api/admin/projects/:id/gallery", requireAuth, async (req, res) => {
  try {
    const { gallery, coverUrl } = req.body as {
      gallery?: GalleryBlock[];
      coverUrl?: string;
    };
    if (!gallery?.length) {
      res.status(400).json({ error: "gallery array is required" });
      return;
    }

    const project = await updateProjectGallery(req.params.id, gallery, coverUrl);
    res.json(project);
  } catch (err) {
    const message = (err as Error).message;
    res.status(message === "Project not found" ? 404 : 400).json({ error: message });
  }
});

// ── Public contact form ───────────────────────────────────────────────────────

const CONTACT_MAX_SUBMISSIONS = 5;
const CONTACT_WINDOW_MS = 15 * 60 * 1000;

app.post("/api/contact", async (req, res) => {
  try {
    if (!checkRateLimit(`contact:${req.ip}`, CONTACT_MAX_SUBMISSIONS, CONTACT_WINDOW_MS)) {
      res.status(429).json({ error: "Too many submissions. Please try again later." });
      return;
    }

    const { name, email, message } = req.body as {
      name?: string;
      email?: string;
      message?: string;
    };

    const entry = await createMessage({
      name: name ?? "",
      email: email ?? "",
      message: message ?? "",
    });
    res.status(201).json({ ok: true, id: entry._id });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.use(handleMulterError);

// ── Production note ───────────────────────────────────────────────────────────
// Frontend is served by Next.js. This process only exposes the API + uploads.

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});

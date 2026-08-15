"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  addProjectImages,
  createCategory,
  createProject,
  deleteCategory,
  deleteProject,
  deleteProjectImage,
  getAdminCategories,
  getAdminProjects,
  imageFilename,
  logout,
  setCoverImage,
  updateCategory,
  updateProject,
  updateProjectGallery,
} from "@/lib/api-client";
import CategoryIcon, { CategoryIconGlyph } from "./components/CategoryIcon";
import AdminLogo from "./components/AdminLogo";
import ConfirmDialog from "./components/ConfirmDialog";
import ProjectPreview from "./components/ProjectPreview";
import {
  CATEGORY_ICON_IDS,
  CATEGORY_ICON_LABELS,
  DEFAULT_CATEGORY_ICON_ID,
  type CategoryIconId,
} from "./data/categoryIcons";
import type {
  CategoryItem,
  GalleryBlock,
  Project,
  TextAlign,
  TextSize,
} from "@/types/cms";
import { MAX_PROJECTS, MAX_IMAGES_PER_PROJECT } from "@/types/cms";
import { LABEL, INPUT, SECTION_TITLE, BTN_PRIMARY, BTN_GHOST, BODY, MUTED, panelStyle } from "./styles";

const MAX_CATEGORIES = 10;

type AdminTab = "projects" | "categories";
type ProjectMode = "list" | "create" | "edit";
type ProjectLayout = "default" | "reversed";

interface FormState {
  title: string;
  category: string;
  location: string;
  year: string;
  area: string;
  shortDescription: string;
  description: string;
  status: "published" | "draft";
  layout: ProjectLayout;
}

type GallerySlot =
  | { id: string; kind: "existing-image"; url: string }
  | { id: string; kind: "new-image"; file: File; preview: string }
  | {
      id: string;
      kind: "text";
      heading: string;
      content: string;
      align: TextAlign;
      size: TextSize;
    };

function galleryFromProject(project: Project): GallerySlot[] {
  const blocks =
    project.gallery?.length > 0
      ? project.gallery
      : project.images.map((img) => ({ type: "image" as const, url: img.url }));

  return blocks.map((block, i) => {
    if (block.type === "text") {
      return {
        id: `text-${i}-${block.content.slice(0, 8)}`,
        kind: "text" as const,
        heading: block.heading ?? "",
        content: block.content,
        align: block.align ?? "left",
        size: block.size ?? "md",
      };
    }
    return { id: block.url, kind: "existing-image" as const, url: block.url };
  });
}

function slotsToPreviewGallery(slots: GallerySlot[]): GalleryBlock[] {
  return slots.map((slot) => {
    if (slot.kind === "text")
      return {
        type: "text",
        heading: slot.heading,
        content: slot.content,
        align: slot.align,
        size: slot.size,
      };
    return {
      type: "image",
      url: slot.kind === "existing-image" ? slot.url : slot.preview,
    };
  });
}

function buildGalleryPayload(slots: GallerySlot[]) {
  let fileIndex = 0;
  return slots.map((slot) => {
    if (slot.kind === "text")
      return {
        type: "text" as const,
        heading: slot.heading,
        content: slot.content,
        align: slot.align,
        size: slot.size,
      };
    if (slot.kind === "existing-image") return { type: "image" as const, url: slot.url };
    return { type: "image" as const, fileIndex: fileIndex++ };
  });
}

function imageCoverIndex(slots: GallerySlot[], coverId: string | null): number {
  if (!coverId) return 0;
  let idx = 0;
  for (const slot of slots) {
    if (slot.kind === "text") continue;
    if (slot.id === coverId) return idx;
    idx++;
  }
  return 0;
}

function IconPicker({
  value,
  onChange,
}: {
  value: CategoryIconId;
  onChange: (id: CategoryIconId) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {CATEGORY_ICON_IDS.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className="flex flex-col items-center gap-1 p-2 border transition-colors"
          style={{
            borderColor: value === id ? "var(--foreground)" : "var(--line)",
            backgroundColor: value === id ? "var(--surface)" : "transparent",
          }}
          title={CATEGORY_ICON_LABELS[id]}
        >
          <CategoryIconGlyph iconId={id} />
          <span className="text-[9px] uppercase tracking-wider text-foreground/70">
            {CATEGORY_ICON_LABELS[id]}
          </span>
        </button>
      ))}
    </div>
  );
}

const EMPTY_FORM: FormState = {
  title: "",
  category: "",
  location: "",
  year: "",
  area: "",
  shortDescription: "",
  description: "",
  status: "draft",
  layout: "default",
};

function projectToForm(project: Project): FormState {
  return {
    title: project.title,
    category: project.category,
    location: project.location,
    year: project.year?.toString() ?? "",
    area: project.area?.toString() ?? "",
    shortDescription: project.shortDescription,
    description: project.description,
    status: project.status,
    layout: project.layout ?? "default",
  };
}

function CategoriesTab({
  categories,
  projects,
  onRefresh,
}: {
  categories: CategoryItem[];
  projects: Project[];
  onRefresh: () => void;
}) {
  const [newName, setNewName] = useState("");
  const [newIconId, setNewIconId] = useState<CategoryIconId>(DEFAULT_CATEGORY_ICON_ID);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIconId, setEditIconId] = useState<CategoryIconId>(DEFAULT_CATEGORY_ICON_ID);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const atLimit = categories.length >= MAX_CATEGORIES;

  const projectCountFor = (name: string) =>
    projects.filter((p) => p.category === name).length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await createCategory(newName, newIconId);
      setNewName("");
      setNewIconId(DEFAULT_CATEGORY_ICON_ID);
      setSuccess("Category added");
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRename = async (id: string) => {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await updateCategory(id, editName, editIconId);
      setEditingId(null);
      setSuccess("Category updated");
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await deleteCategory(pendingDelete.id);
      setSuccess("Category deleted");
      setPendingDelete(null);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <p className={BODY}>
          {categories.length} / {MAX_CATEGORIES} categories
        </p>
      </div>

      {error && <p className={`${BODY} text-red-600`}>{error}</p>}
      {success && <p className={BODY}>{success}</p>}

      <form onSubmit={handleAdd} className="p-4 sm:p-5 md:p-6 space-y-4" style={panelStyle()}>
        <h3 className={SECTION_TITLE}>Add Category</h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category name"
            disabled={atLimit || loading}
            className={`flex-1 ${INPUT}`}
            style={{ borderColor: "var(--line)" }}
            required
          />
          <button
            type="submit"
            disabled={atLimit || loading}
            className={BTN_PRIMARY}
            style={{ borderColor: "var(--foreground)" }}
          >
            Add
          </button>
        </div>
        {atLimit && (
          <p className={MUTED}>Maximum of {MAX_CATEGORIES} categories reached.</p>
        )}
        <div>
          <p className={`${LABEL} mt-4`}>Icon</p>
          <IconPicker value={newIconId} onChange={setNewIconId} />
        </div>
      </form>

      <div className="space-y-2">
        {categories.length === 0 ? (
          <p className="text-muted text-sm">No categories yet. Add one above.</p>
        ) : (
          categories.map((cat) => {
            const inUse = projectCountFor(cat.name);
            const isEditing = editingId === cat._id;
            return (
              <div
                key={cat._id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
                style={panelStyle()}
              >
                {isEditing ? (
                  <div className="flex-1 space-y-3 min-w-0">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={`${INPUT}`}
                      style={{ borderColor: "var(--line)" }}
                    />
                    <IconPicker value={editIconId} onChange={setEditIconId} />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleRename(cat._id)}
                        disabled={loading}
                        className="text-xs font-semibold uppercase tracking-wider text-foreground"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-xs font-semibold uppercase tracking-wider text-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <CategoryIcon iconId={cat.iconId} category={cat.name} />
                      <div>
                        <p className="font-heading tracking-wide">{cat.name}</p>
                        <p className={`${MUTED} mt-0.5`}>
                          {inUse > 0
                            ? `Used by ${inUse} project${inUse === 1 ? "" : "s"}`
                            : "Not in use"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat._id);
                          setEditName(cat.name);
                          setEditIconId((cat.iconId as CategoryIconId) || DEFAULT_CATEGORY_ICON_ID);
                        }}
                        className="text-xs font-semibold uppercase tracking-wider text-muted hover:text-foreground"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ id: cat._id, name: cat.name })
                        }
                        disabled={inUse > 0 || loading}
                        title={inUse > 0 ? "Cannot delete while in use" : undefined}
                        className="text-[10px] tracking-[0.2em] uppercase text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this category?"
        description={
          pendingDelete
            ? `"${pendingDelete.name}" will be removed. This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete category"
        danger
        busy={loading}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!loading) setPendingDelete(null);
        }}
      />
    </div>
  );
}

const ALIGN_OPTIONS: { id: TextAlign; label: string }[] = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

const SIZE_OPTIONS: { id: TextSize; label: string }[] = [
  { id: "sm", label: "Small" },
  { id: "md", label: "Medium" },
  { id: "lg", label: "Large" },
];

const BULLET_PREFIX = "- ";

/**
 * Formatting controls for one text block. Bold and underline write the same
 * `**` / `__` markers the public `RichText` renderer understands, so what the
 * textarea holds is always plain, readable text — no hidden HTML.
 */
function TextBlockEditor({
  slot,
  onHeadingChange,
  onTextChange,
  onAlignChange,
  onSizeChange,
}: {
  slot: Extract<GallerySlot, { kind: "text" }>;
  onHeadingChange: (id: string, heading: string) => void;
  onTextChange: (id: string, content: string) => void;
  onAlignChange: (id: string, align: TextAlign) => void;
  onSizeChange: (id: string, size: TextSize) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const commit = (next: string, selStart: number, selEnd: number) => {
    onTextChange(slot.id, next);
    // The value lands via React state, so restore focus/selection after the
    // re-render rather than on the stale DOM value.
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  };

  const wrapSelection = (marker: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = slot.content.slice(start, end) || "text";
    const next =
      slot.content.slice(0, start) +
      marker +
      selected +
      marker +
      slot.content.slice(end);
    commit(next, start + marker.length, start + marker.length + selected.length);
  };

  const toggleBullets = () => {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;

    // Grow the selection out to whole lines so a partial highlight still
    // bullets the lines it touches.
    const lineStart = slot.content.lastIndexOf("\n", start - 1) + 1;
    const lineEndRaw = slot.content.indexOf("\n", end);
    const lineEnd = lineEndRaw === -1 ? slot.content.length : lineEndRaw;

    const lines = slot.content.slice(lineStart, lineEnd).split("\n");
    const allBulleted = lines.every(
      (l) => !l.trim() || l.trimStart().startsWith(BULLET_PREFIX),
    );
    const next = lines
      .map((line) => {
        if (!line.trim()) return line;
        return allBulleted
          ? line.replace(/^(\s*)[-*]\s+/, "$1")
          : BULLET_PREFIX + line;
      })
      .join("\n");

    const updated =
      slot.content.slice(0, lineStart) + next + slot.content.slice(lineEnd);
    commit(updated, lineStart, lineStart + next.length);
  };

  const toolButton =
    "px-2.5 py-1.5 text-[11px] font-bold leading-none border transition-colors";
  const toolStyle = {
    borderColor: "rgba(17,17,17,0.2)",
    color: "#111111",
    backgroundColor: "rgba(255,255,255,0.75)",
  } as const;

  const chip = (active: boolean) => ({
    borderColor: active ? "#111111" : "rgba(17,17,17,0.2)",
    color: active ? "#ffffff" : "#222222",
    backgroundColor: active ? "#111111" : "rgba(255,255,255,0.75)",
  });

  return (
    <div className="space-y-2">
      <input
        type="text"
        value={slot.heading}
        onChange={(e) => onHeadingChange(slot.id, e.target.value)}
        className={INPUT}
        style={{ borderColor: "rgba(17,17,17,0.2)", color: "#111111" }}
        placeholder="Heading — e.g. Materials, Site Strategy (optional)"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => wrapSelection("**")}
          className={`${toolButton} font-black`}
          style={toolStyle}
          title="Bold (**text**)"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("__")}
          className={`${toolButton} underline`}
          style={toolStyle}
          title="Underline (__text__)"
        >
          U
        </button>
        <button
          type="button"
          onClick={toggleBullets}
          className={toolButton}
          style={toolStyle}
          title="Bullet points"
        >
          • List
        </button>

        <span className="w-px h-5 self-center" style={{ backgroundColor: "rgba(17,17,17,0.15)" }} aria-hidden />

        {ALIGN_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onAlignChange(slot.id, option.id)}
            className={`${toolButton} uppercase tracking-[0.12em]`}
            style={chip(slot.align === option.id)}
            title={`Align ${option.label.toLowerCase()}`}
          >
            {option.label}
          </button>
        ))}

        <span className="w-px h-5 self-center" style={{ backgroundColor: "rgba(17,17,17,0.15)" }} aria-hidden />

        {SIZE_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onSizeChange(slot.id, option.id)}
            className={`${toolButton} uppercase tracking-[0.12em]`}
            style={chip(slot.size === option.id)}
            title={`${option.label} text`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        value={slot.content}
        onChange={(e) => onTextChange(slot.id, e.target.value)}
        rows={4}
        className={`${INPUT} resize-y`}
        style={{ borderColor: "rgba(17,17,17,0.2)", color: "#111111" }}
        placeholder="Text shown between images in the carousel"
      />
      <p className="text-xs" style={{ color: "#555555" }}>
        Select text, then B or U. Lines starting with “- ” become bullets.
      </p>
    </div>
  );
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

function ReorderableGalleryList({
  slots,
  coverId,
  onReorder,
  onSetCover,
  onRemove,
  onTextChange,
  onHeadingChange,
  onAlignChange,
  onSizeChange,
}: {
  slots: GallerySlot[];
  coverId: string | null;
  onReorder: (slots: GallerySlot[]) => void;
  onSetCover: (id: string) => void;
  onRemove: (id: string) => void;
  onTextChange: (id: string, content: string) => void;
  onHeadingChange: (id: string, heading: string) => void;
  onAlignChange: (id: string, align: TextAlign) => void;
  onSizeChange: (id: string, size: TextSize) => void;
}) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  if (slots.length === 0) return null;

  return (
    <div className="space-y-3" style={{ color: "#111111" }}>
      <p
        className="mb-1 text-sm leading-relaxed"
        style={{ color: "#333333" }}
      >
        Drag to reorder images and text blocks · set a cover image for the
        collapsed view
      </p>
      {slots.map((slot, index) => {
        const isCover = coverId === slot.id;
        const isImage = slot.kind === "existing-image" || slot.kind === "new-image";
        return (
          <div
            key={slot.id}
            draggable
            onDragStart={() => setDragIdx(index)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIdx === null || dragIdx === index) return;
              onReorder(moveItem(slots, dragIdx, index));
              setDragIdx(null);
            }}
            onDragEnd={() => setDragIdx(null)}
            // Wraps on narrow screens: unwrapped, the drag handle, 80px
            // thumbnail and action column left the text-block editor about
            // 35px of usable width on a phone.
            className="flex flex-wrap items-start gap-3 p-3 border cursor-grab active:cursor-grabbing sm:flex-nowrap sm:gap-4"
            style={{
              ...panelStyle(),
              borderColor: isCover ? "#111111" : "rgba(17,17,17,0.18)",
              opacity: dragIdx === index ? 0.55 : 1,
            }}
          >
            <span
              className="text-lg select-none mt-2"
              style={{ color: "#111111" }}
              aria-hidden
            >
              ⠿
            </span>
            {isImage ? (
              <img
                src={slot.kind === "existing-image" ? slot.url : slot.preview}
                alt=""
                className="w-20 h-20 object-cover shrink-0"
              />
            ) : (
              <div
                className="w-20 h-20 shrink-0 grid place-items-center border text-xs font-bold uppercase tracking-wider"
                style={{ borderColor: "rgba(17,17,17,0.18)", color: "#111111" }}
              >
                Text
              </div>
            )}
            <div className="w-full basis-full min-w-0 space-y-1 sm:w-auto sm:flex-1 sm:basis-auto">
              {slot.kind === "text" ? (
                <TextBlockEditor
                  slot={slot}
                  onHeadingChange={onHeadingChange}
                  onTextChange={onTextChange}
                  onAlignChange={onAlignChange}
                  onSizeChange={onSizeChange}
                />
              ) : (
                <>
                  <p className="text-sm font-bold" style={{ color: "#111111" }}>
                    Image {index + 1}
                    {isCover && (
                      <span
                        className="ml-2 text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: "#8a7048" }}
                      >
                        Cover
                      </span>
                    )}
                  </p>
                  <p className="text-sm" style={{ color: "#333333" }}>
                    {slot.kind === "new-image" ? "New upload" : "Saved image"}
                  </p>
                </>
              )}
            </div>
            <div className="flex flex-row gap-4 shrink-0 sm:flex-col sm:gap-2">
              {isImage && (
                <button
                  type="button"
                  onClick={() => onSetCover(slot.id)}
                  className="text-[10px] font-bold uppercase tracking-[0.16em] text-left"
                  style={{ color: isCover ? "#111111" : "#222222" }}
                >
                  {isCover ? "Cover" : "Set cover"}
                </button>
              )}
              <button
                type="button"
                onClick={() => onRemove(slot.id)}
                className="text-[10px] font-bold uppercase tracking-[0.16em] text-left"
                style={{ color: "#b42318" }}
              >
                Remove
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProjectForm({
  mode,
  initial,
  editing,
  categories,
  onSave,
  onCancel,
}: {
  mode: "create" | "edit";
  initial: FormState;
  editing?: Project;
  categories: CategoryItem[];
  onSave: (message: string) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [slots, setSlots] = useState<GallerySlot[]>(() =>
    editing ? galleryFromProject(editing) : [],
  );
  const [coverId, setCoverId] = useState<string | null>(() => {
    if (!editing) return null;
    const imageSlot = galleryFromProject(editing).find(
      (s) =>
        (s.kind === "existing-image" && s.url === editing.coverImage) ||
        s.kind === "existing-image",
    );
    if (editing.coverImage) {
      const match = galleryFromProject(editing).find(
        (s) => s.kind === "existing-image" && s.url === editing.coverImage,
      );
      if (match) return match.id;
    }
    return imageSlot?.id ?? null;
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!form.category && categories[0]) {
      setForm((f) => ({ ...f, category: categories[0]!.name }));
    }
  }, [categories, form.category]);

  const imageCount = slots.filter(
    (s) => s.kind === "existing-image" || s.kind === "new-image",
  ).length;
  const imagesAtLimit = imageCount >= MAX_IMAGES_PER_PROJECT;

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    const valid = list.filter((f) => ["image/png", "image/jpeg"].includes(f.type));
    if (valid.length !== list.length) {
      setError("Only PNG and JPEG images are allowed");
    } else {
      setError("");
    }
    if (!valid.length) return;

    const remaining = MAX_IMAGES_PER_PROJECT - imageCount;
    if (remaining <= 0) {
      setError(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project`);
      return;
    }

    const accepted = valid.slice(0, remaining);
    if (accepted.length < valid.length) {
      setError(
        `Only ${remaining} more image${remaining === 1 ? "" : "s"} allowed (max ${MAX_IMAGES_PER_PROJECT})`,
      );
    }

    const newSlots: GallerySlot[] = accepted.map((file) => ({
      id: `new-${file.name}-${file.size}-${Math.random()}`,
      kind: "new-image",
      file,
      preview: URL.createObjectURL(file),
    }));
    setSlots((prev) => [...prev, ...newSlots]);
    if (!coverId) {
      const firstImage = [...slots, ...newSlots].find(
        (s) => s.kind === "existing-image" || s.kind === "new-image",
      );
      if (firstImage) setCoverId(firstImage.id);
    }
  };

  useEffect(() => {
    return () => {
      slots.forEach((s) => {
        if (s.kind === "new-image") URL.revokeObjectURL(s.preview);
      });
    };
  }, [slots]);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const requestRemoveSlot = (id: string) => {
    const slot = slots.find((s) => s.id === id);
    if (!slot) return;
    if (slot.kind === "existing-image" && editing) {
      setPendingRemoveId(id);
      return;
    }
    void removeSlot(id);
  };

  const removeSlot = async (id: string) => {
    const slot = slots.find((s) => s.id === id);
    if (!slot) return;

    if (slot.kind === "existing-image" && editing) {
      setLoading(true);
      try {
        const updated = await deleteProjectImage(editing._id, imageFilename(slot.url));
        const nextSlots = galleryFromProject(updated);
        setSlots(nextSlots);
        const coverSlot = nextSlots.find(
          (s) =>
            (s.kind === "existing-image" && s.url === updated.coverImage) ||
            (s.kind === "existing-image" && !updated.coverImage),
        );
        setCoverId(coverSlot?.id ?? null);
        setPendingRemoveId(null);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
      return;
    }

    setSlots((prev) => prev.filter((s) => s.id !== id));
    if (coverId === id) {
      const remaining = slots.filter((s) => s.id !== id);
      const firstImage = remaining.find(
        (s) => s.kind === "existing-image" || s.kind === "new-image",
      );
      setCoverId(firstImage?.id ?? null);
    }
  };

  const handleTextChange = (id: string, content: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id && s.kind === "text" ? { ...s, content } : s)),
    );
  };

  const handleHeadingChange = (id: string, heading: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id && s.kind === "text" ? { ...s, heading } : s)),
    );
  };

  const handleAlignChange = (id: string, align: TextAlign) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id && s.kind === "text" ? { ...s, align } : s)),
    );
  };

  const handleSizeChange = (id: string, size: TextSize) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id && s.kind === "text" ? { ...s, size } : s)),
    );
  };

  const handleAddTextBlock = () => {
    setSlots((prev) => [
      ...prev,
      {
        id: `text-${Date.now()}`,
        kind: "text",
        heading: "",
        content: "",
        align: "left",
        size: "md",
      },
    ]);
  };

  const handleSetCover = async (id: string) => {
    setCoverId(id);
    const slot = slots.find((s) => s.id === id);
    if (slot?.kind === "existing-image" && editing) {
      setLoading(true);
      try {
        await setCoverImage(editing._id, slot.url);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }
  };

  const previewGallery = slotsToPreviewGallery(slots);
  const coverSlot = slots.find((s) => s.id === coverId);
  const coverImageUrl =
    coverSlot && (coverSlot.kind === "existing-image" || coverSlot.kind === "new-image")
      ? coverSlot.kind === "existing-image"
        ? coverSlot.url
        : coverSlot.preview
      : previewGallery.find((b) => b.type === "image")?.url;

  const categoryIconId =
    categories.find((c) => c.name === form.category)?.iconId ?? DEFAULT_CATEGORY_ICON_ID;

  const hasImage = slots.some(
    (s) => s.kind === "existing-image" || s.kind === "new-image",
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!hasImage) throw new Error("At least one image is required");

      if (mode === "create") {
        const coverIndex = imageCoverIndex(slots, coverId);
        const galleryPayload = buildGalleryPayload(slots);

        const fd = new FormData();
        fd.append("title", form.title);
        fd.append("category", form.category);
        fd.append("location", form.location);
        if (form.year) fd.append("year", form.year);
        if (form.area) fd.append("area", form.area);
        fd.append("shortDescription", form.shortDescription);
        fd.append("description", form.description);
        fd.append("status", form.status);
        fd.append("layout", form.layout);
        fd.append("coverIndex", String(coverIndex));
        fd.append("gallery", JSON.stringify(galleryPayload));

        slots.forEach((slot) => {
          if (slot.kind === "new-image") fd.append("images", slot.file);
        });

        await createProject(fd);
        onSave("Project created");
      } else if (editing) {
        const prevImageCount = editing.images.length;
        await updateProject(editing._id, {
          title: form.title,
          category: form.category,
          location: form.location,
          year: form.year ? Number(form.year) : undefined,
          area: form.area ? Number(form.area) : undefined,
          shortDescription: form.shortDescription,
          description: form.description,
          status: form.status,
          layout: form.layout,
        });

        const newFiles = slots
          .filter((s): s is Extract<GallerySlot, { kind: "new-image" }> => s.kind === "new-image")
          .map((s) => s.file);

        let updated = editing;
        if (newFiles.length > 0) {
          updated = await addProjectImages(editing._id, newFiles);
        }

        let newUrlIdx = 0;
        const addedUrls = updated.images.slice(prevImageCount).map((img) => img.url);
        const gallery: GalleryBlock[] = slots
          .map((slot): GalleryBlock | null => {
            if (slot.kind === "text")
              return {
                type: "text",
                heading: slot.heading,
                content: slot.content,
                align: slot.align,
                size: slot.size,
              };
            if (slot.kind === "existing-image") return { type: "image", url: slot.url };
            const url = addedUrls[newUrlIdx++] ?? "";
            return url ? { type: "image", url } : null;
          })
          .filter((b): b is GalleryBlock => b !== null);

        const coverSlotNow = slots.find((s) => s.id === coverId);
        let coverUrl: string | undefined;
        if (coverSlotNow?.kind === "existing-image") coverUrl = coverSlotNow.url;
        else if (coverSlotNow?.kind === "new-image") {
          const newIdx = slots.filter((s) => s.kind === "new-image").findIndex((s) => s.id === coverId);
          coverUrl = addedUrls[newIdx];
        }

        await updateProjectGallery(editing._id, gallery, coverUrl);
        onSave("Project updated");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const field = (
    label: string,
    key: keyof FormState,
    opts?: { multiline?: boolean; type?: string; hint?: string },
  ) => (
    <div>
      <label className={LABEL} style={{ color: "#222222" }}>
        {label}
      </label>
      {opts?.multiline ? (
        <textarea
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          rows={key === "description" ? 6 : 3}
          className={`${INPUT} resize-y`}
          style={{ borderColor: "rgba(17,17,17,0.2)", color: "#111111", backgroundColor: "#ffffff" }}
          required={key === "title" || key === "location"}
        />
      ) : (
        <input
          type={opts?.type ?? "text"}
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          className={INPUT}
          style={{ borderColor: "rgba(17,17,17,0.2)", color: "#111111", backgroundColor: "#ffffff" }}
          required={key === "title" || key === "location"}
        />
      )}
      {opts?.hint && (
        <p className="mt-1.5 text-sm" style={{ color: "#333333" }}>
          {opts.hint}
        </p>
      )}
    </div>
  );

  return (
    // The form column stays a comfortable reading width; the live preview
    // below it spans the full admin page so the film-roll has room to show
    // more than one reel item at a time.
    <div
      className="admin-form space-y-8"
      style={{ color: "#111111", backgroundColor: "transparent" }}
    >
      <div className="max-w-4xl space-y-8">
        <div className="pb-2">
          <p
            className="text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: "#8a7048" }}
          >
            {mode === "create" ? "New project" : "Editing project"}
          </p>
          <h2
            className="mt-2 font-sans font-black text-2xl uppercase tracking-[-0.03em]"
            style={{ color: "#111111" }}
          >
            {mode === "create" ? "Create project" : form.title || "Edit project"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <p
              className="px-4 py-3 text-sm border"
              style={{
                color: "#b42318",
                borderColor: "rgba(180,35,24,0.35)",
                backgroundColor: "#fff5f5",
              }}
            >
              {error}
            </p>
          )}

          <div
            className="p-4 sm:p-6 md:p-8 space-y-6"
            style={panelStyle()}
          >
            <h3
              className="text-[11px] font-bold tracking-[0.2em] uppercase"
              style={{ color: "#111111" }}
            >
              Details
            </h3>
            <div className="grid gap-5 sm:grid-cols-2">
              {field("Title", "title")}
              <div>
                <label className={LABEL}>Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className={INPUT}
                  style={{ borderColor: "var(--line)", color: "#111" }}
                  required
                >
                  {categories.length === 0 ? (
                    <option value="">No categories — add one first</option>
                  ) : (
                    categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              {field("Location", "location")}
              {field("Year", "year", { type: "number" })}
              {field("Area (m²)", "area", { type: "number" })}
            </div>
            {field("Short Description", "shortDescription", {
              multiline: true,
              hint: `${form.shortDescription.length} characters — shown as teaser`,
            })}
            {field("Description", "description", { multiline: true })}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={LABEL}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      status: e.target.value as "published" | "draft",
                    }))
                  }
                  className={INPUT}
                  style={{ borderColor: "var(--line)", color: "#111" }}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div>
                <label className={LABEL}>Layout</label>
                <select
                  value={form.layout}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      layout: e.target.value as ProjectLayout,
                    }))
                  }
                  className={INPUT}
                  style={{ borderColor: "var(--line)", color: "#111" }}
                >
                  <option value="default">Text left · Photos right</option>
                  <option value="reversed">Photos left · Text right</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 md:p-8 space-y-6" style={panelStyle()}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className={SECTION_TITLE} style={{ color: "#111111" }}>
                Gallery
              </h3>
              <p className="text-sm" style={{ color: "#333333" }}>
                {imageCount} / {MAX_IMAGES_PER_PROJECT} images
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!imagesAtLimit) setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                if (imagesAtLimit) {
                  e.preventDefault();
                  setDragOver(false);
                  setError(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project`);
                  return;
                }
                handleDrop(e);
              }}
              onClick={() => {
                if (imagesAtLimit) {
                  setError(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project`);
                  return;
                }
                fileInputRef.current?.click();
              }}
              className={`border border-dashed px-6 py-12 text-center transition-colors ${
                imagesAtLimit ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
              style={{
                borderColor: dragOver ? "#111111" : "rgba(17,17,17,0.25)",
                backgroundColor: dragOver
                  ? "rgba(245,245,245,0.85)"
                  : "rgba(255,255,255,0.45)",
              }}
            >
              <p className="text-sm font-bold" style={{ color: "#111111" }}>
                {imagesAtLimit
                  ? "Image limit reached"
                  : "Drop images here or click to browse"}
              </p>
              <p className="text-sm mt-2" style={{ color: "#333333" }}>
                PNG or JPEG · max {MAX_IMAGES_PER_PROJECT} images · drag rows below to
                reorder
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                multiple
                disabled={imagesAtLimit}
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files ?? []);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAddTextBlock}
                className="inline-flex items-center px-4 py-2.5 text-[10px] font-bold tracking-[0.16em] uppercase border"
                style={{
                  borderColor: "rgba(17,17,17,0.2)",
                  color: "#111111",
                  backgroundColor: "rgba(255,255,255,0.55)",
                }}
              >
                + Add text block
              </button>
            </div>

            <ReorderableGalleryList
              slots={slots}
              coverId={coverId}
              onReorder={setSlots}
              onSetCover={handleSetCover}
              onRemove={requestRemoveSlot}
              onTextChange={handleTextChange}
              onHeadingChange={handleHeadingChange}
              onAlignChange={handleAlignChange}
              onSizeChange={handleSizeChange}
            />
          </div>

          <div
            className="sticky bottom-0 z-10 flex flex-wrap gap-3 py-4 border-t"
            style={{
              borderColor: "rgba(17,17,17,0.16)",
              backgroundColor: "rgba(255,255,255,0.78)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
            }}
          >
            <button
              type="submit"
              disabled={loading || categories.length === 0}
              className={BTN_PRIMARY}
            >
              {loading
                ? "Saving…"
                : mode === "create"
                  ? "Create project"
                  : "Save changes"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className={BTN_GHOST}
              style={{ color: "#111111", border: "1px solid rgba(17,17,17,0.2)" }}
            >
              Cancel
            </button>
            {categories.length === 0 && (
              <p className="self-center text-sm" style={{ color: "#333333" }}>
                Add a category before saving a project.
              </p>
            )}
          </div>
        </form>
      </div>

      <ProjectPreview
        title={form.title}
        category={form.category}
        location={form.location}
        year={form.year}
        area={form.area}
        shortDescription={form.shortDescription}
        description={form.description}
        gallery={previewGallery}
        coverImageUrl={coverImageUrl}
        layout={form.layout}
        categoryIconId={categoryIconId}
      />

      <ConfirmDialog
        open={!!pendingRemoveId}
        title="Remove this image?"
        description="It will be deleted from the project gallery. This cannot be undone."
        confirmLabel="Remove image"
        danger
        busy={loading}
        onConfirm={() => {
          if (pendingRemoveId) void removeSlot(pendingRemoveId);
        }}
        onCancel={() => {
          if (!loading) setPendingRemoveId(null);
        }}
      />
    </div>
  );
}

export default function AdminDashboard({ onLoggedOut }: { onLoggedOut: () => void }) {
  const [tab, setTab] = useState<AdminTab>("projects");
  const [projectMode, setProjectMode] = useState<ProjectMode>("list");
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [editing, setEditing] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projectData, categoryData] = await Promise.all([
        getAdminProjects(),
        getAdminCategories(),
      ]);
      setProjects(projectData);
      setCategories(categoryData);
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) onLoggedOut();
    } finally {
      setLoading(false);
    }
  }, [onLoggedOut]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogout = async () => {
    await logout();
    onLoggedOut();
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError("");
    try {
      await deleteProject(pendingDelete.id);
      setSuccess("Project deleted");
      setPendingDelete(null);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="min-h-screen px-4 sm:px-6 md:px-12 pt-5 md:pt-6 pb-10"
      style={{ backgroundColor: "transparent", color: "#111111" }}
    >
      <header
        className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-5 border-b"
        style={{ borderColor: "var(--line)" }}
      >
        <div className="flex flex-wrap items-center gap-5 md:gap-7">
          <AdminLogo size="lg" />
          <div className="hidden sm:block w-px h-12 self-center" style={{ backgroundColor: "rgba(17,17,17,0.15)" }} aria-hidden />
          <div>
            <h1 className="font-heading text-3xl tracking-[0.2em] uppercase text-foreground">Admin</h1>
            <p className={`${MUTED} mt-1`}>Manage projects and categories</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/" className={`${MUTED} hover:text-foreground`}>
            View site
          </Link>
          <button type="button" onClick={handleLogout} className={`${MUTED} hover:text-foreground`}>
            Sign out
          </button>
        </div>
      </header>

      <div className="flex gap-6 mb-8 border-b" style={{ borderColor: "var(--line)" }}>
        {(["projects", "categories"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setProjectMode("list");
              setEditing(null);
              setSuccess("");
              setError("");
            }}
            className={`pb-3 text-xs font-semibold tracking-[0.2em] uppercase transition-colors border-b-2 -mb-px ${
              tab === t
                ? "text-foreground border-foreground"
                : "text-muted border-transparent hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
      {success && <p className="text-sm text-foreground mb-4">{success}</p>}

      {tab === "categories" && (
        <CategoriesTab categories={categories} projects={projects} onRefresh={loadData} />
      )}

      {tab === "projects" && projectMode === "list" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <p className={BODY}>
              {projects.length} / {MAX_PROJECTS} projects
            </p>
            <button
              type="button"
              onClick={() => {
                setProjectMode("create");
                setEditing(null);
                setSuccess("");
              }}
              disabled={projects.length >= MAX_PROJECTS}
              className={BTN_PRIMARY}
              style={{ borderColor: "var(--foreground)" }}
            >
              + New Project
            </button>
          </div>
          {projects.length >= MAX_PROJECTS && (
            <p className={`${MUTED} mb-6`}>Maximum of {MAX_PROJECTS} projects reached.</p>
          )}

          {loading ? (
            <p className="text-muted">Loading…</p>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center" style={panelStyle()}>
              <p className="text-muted">No projects yet.</p>
              <p className="text-xs text-muted mt-2">Create your first project to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                  style={panelStyle()}
                >
                  <div className="flex items-center gap-4">
                    <img src={p.coverImage} alt="" className="w-16 h-16 object-cover" />
                    <div>
                      <p className="font-heading tracking-wide">{p.title}</p>
                      <p className="text-xs text-muted">
                        {p.category} · {p.location}
                      </p>
                      <span
                        className="text-[9px] uppercase tracking-wider mt-1 inline-block px-2 py-0.5 border"
                        style={{
                          borderColor: "var(--line)",
                          color: p.status === "published" ? "var(--foreground)" : "var(--muted)",
                        }}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p);
                        setProjectMode("edit");
                        setSuccess("");
                      }}
                      className="text-[10px] tracking-[0.2em] uppercase text-muted hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ id: p._id, title: p.title })
                      }
                      className="text-[10px] tracking-[0.2em] uppercase text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "projects" && (projectMode === "create" || projectMode === "edit") && (
        <ProjectForm
          mode={projectMode}
          initial={editing ? projectToForm(editing) : { ...EMPTY_FORM, category: categories[0]?.name ?? "" }}
          editing={editing ?? undefined}
          categories={categories}
          onSave={(msg) => {
            setProjectMode("list");
            setEditing(null);
            setSuccess(msg);
            loadData();
          }}
          onCancel={() => {
            setProjectMode("list");
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this project permanently?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" and its gallery images will be removed. This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete project"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </div>
  );
}

// Shared style tokens for the admin login shell and dashboard.
export const LABEL =
  "admin-form-label block text-[10px] font-bold tracking-[0.18em] uppercase text-[#222] mb-2";
// 16px below `sm`: a smaller font makes iOS Safari zoom the page in whenever
// the field takes focus, and it never zooms back out.
export const INPUT =
  "admin-field w-full px-3.5 py-3 text-[16px] sm:text-sm text-[#111] bg-white border border-[#111]/20 outline-none transition-colors placeholder:text-[#757575]";
export const SECTION_TITLE =
  "admin-form-title text-[11px] font-bold tracking-[0.2em] uppercase text-[#111]";
export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 px-5 py-3 text-[10px] font-bold tracking-[0.2em] uppercase border border-[#111] bg-[#111] text-white transition-colors hover:bg-transparent hover:text-[#111] disabled:opacity-40 disabled:pointer-events-none";
export const BTN_GHOST =
  "inline-flex items-center justify-center gap-2 px-5 py-3 text-[10px] font-bold tracking-[0.16em] uppercase text-[#222] border border-transparent hover:text-[#111] hover:border-[#111]/20 transition-colors disabled:opacity-40";
export const BTN_DANGER =
  "text-[10px] font-bold tracking-[0.18em] uppercase text-[#b42318] hover:opacity-80 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity";
export const BODY = "text-sm text-[#111] leading-relaxed";
export const MUTED = "admin-form-hint text-sm text-[#555] leading-relaxed";
export const META =
  "admin-form-meta text-[10px] font-bold tracking-[0.16em] uppercase text-[#555]";

export function panelStyle() {
  return {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    border: "1px solid rgba(17, 17, 17, 0.14)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
  } as const;
}

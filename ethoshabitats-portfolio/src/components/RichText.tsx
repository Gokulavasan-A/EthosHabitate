import { Fragment, type ReactNode } from "react";
import type { TextAlign, TextSize } from "@/types/cms";

/**
 * Renders the light markup a CMS text block can carry:
 *
 *   **bold**      __underline__      "- " / "* " at line start for a bullet
 *
 * Deliberately not HTML. The admin toolbar writes these markers into a plain
 * textarea and this renders them as React elements, so an authored block can
 * never inject markup into the exhibition.
 */

const BULLET = /^\s*[-*]\s+/;

// Each step is a genuine jump, and the whole scale sits higher than it did —
// the old range topped out at 16px, which read as small print next to the
// reel's imagery. Sizes stay responsive pairs so they stay in proportion on
// a phone rather than overwhelming a 300px-wide pane.
const SIZE_CLASS: Record<TextSize, string> = {
  sm: "text-sm md:text-base",
  md: "text-base md:text-lg",
  lg: "text-lg md:text-2xl",
};

type Span = { text: string; bold: boolean; underline: boolean };

/** Toggles on each marker. State resets per line, so an unclosed `**` can't bleed. */
function parseInline(line: string): Span[] {
  const spans: Span[] = [];
  let bold = false;
  let underline = false;
  let buffer = "";

  const flush = () => {
    if (buffer) spans.push({ text: buffer, bold, underline });
    buffer = "";
  };

  for (let i = 0; i < line.length; i++) {
    const pair = line.slice(i, i + 2);
    if (pair === "**") {
      flush();
      bold = !bold;
      i++;
    } else if (pair === "__") {
      flush();
      underline = !underline;
      i++;
    } else {
      buffer += line[i];
    }
  }
  flush();
  return spans;
}

function renderLine(line: string, keyPrefix: string): ReactNode[] {
  return parseInline(line).map((span, i) => {
    const key = `${keyPrefix}-${i}`;
    if (span.bold && span.underline) {
      return (
        <strong key={key} className="font-semibold underline underline-offset-2">
          {span.text}
        </strong>
      );
    }
    if (span.bold) {
      return (
        <strong key={key} className="font-semibold">
          {span.text}
        </strong>
      );
    }
    if (span.underline) {
      return (
        <u key={key} className="underline underline-offset-2">
          {span.text}
        </u>
      );
    }
    return <Fragment key={key}>{span.text}</Fragment>;
  });
}

type Block =
  | { kind: "list"; items: string[] }
  | { kind: "paragraph"; lines: string[] };

/** Consecutive bullets become one list; a blank line starts a new paragraph. */
function toBlocks(content: string): Block[] {
  const blocks: Block[] = [];

  for (const raw of content.split("\n")) {
    const line = raw.trimEnd();
    const last = blocks[blocks.length - 1];

    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      continue;
    }

    if (!line.trim()) {
      // Sentinel: an empty paragraph nothing appends to, so the next line
      // starts a fresh one.
      if (last?.kind !== "paragraph" || last.lines.length) {
        blocks.push({ kind: "paragraph", lines: [] });
      }
      continue;
    }

    if (last?.kind === "paragraph" && last.lines.length) last.lines.push(line);
    else blocks.push({ kind: "paragraph", lines: [line] });
  }

  return blocks;
}

export default function RichText({
  content,
  size = "md",
  align = "left",
  className = "",
}: {
  content: string;
  size?: TextSize;
  align?: TextAlign;
  className?: string;
}) {
  const blocks = toBlocks(content);
  // Left-aligned lists get a hanging indent (markers outside); centred and
  // right-aligned ones keep the marker inline so it travels with the text
  // instead of stranding itself against the left edge.
  const listClass =
    align === "left" ? "list-disc pl-4" : "list-disc list-inside";

  return (
    <div className={`${SIZE_CLASS[size]} leading-relaxed ${className}`}>
      {blocks.map((block, i) => {
        if (block.kind === "list") {
          return (
            <ul
              key={i}
              className={`mt-2 first:mt-0 space-y-1 marker:text-[#C2A478] ${listClass}`}
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderLine(item, `${i}-${j}`)}</li>
              ))}
            </ul>
          );
        }
        if (!block.lines.length) return null;
        return (
          <p key={i} className="mt-2 first:mt-0">
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {renderLine(line, `${i}-${j}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

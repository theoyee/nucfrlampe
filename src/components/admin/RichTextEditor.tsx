"use client";

import { useRef } from "react";
import { Bold, Heading2, Italic, Link2, List, Quote } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  rows?: number;
  id?: string;
}

/**
 * Safe structured content editor producing clean plain text paragraphs with
 * lightweight Markdown markers (rendered safely via React, never raw HTML).
 */
export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write article paragraphs here. Leave a blank line between paragraphs.",
  rows = 12,
  id,
}: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function wrapSelection(prefix: string, suffix = "", fallback = "text") {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const next =
      value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  return (
    <div className="overflow-hidden rounded-control border border-rule bg-white focus-within:border-union">
      <div className="flex flex-wrap items-center gap-1 border-b border-rule bg-paper px-2.5 py-2">
        <button
          type="button"
          onClick={() => wrapSelection("\n## ", "", "Section heading")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Heading"
          aria-label="Insert heading"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("**", "**", "important text")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Bold"
          aria-label="Bold text"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("*", "*", "emphasis")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Italic"
          aria-label="Italic text"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("\n- ", "", "List item")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Bullet list"
          aria-label="Insert bullet list item"
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("\n> ", "", "Quoted statement")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Quote"
          aria-label="Insert quote"
        >
          <Quote className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => wrapSelection("[", "](https://)", "link label")}
          className="inline-flex h-8 w-8 items-center justify-center rounded text-forest hover:bg-mist"
          title="Link"
          aria-label="Insert link"
        >
          <Link2 className="h-4 w-4" />
        </button>
        <span className="ml-auto hidden text-[11px] text-muted sm:inline">
          Blank line creates a new paragraph
        </span>
      </div>
      <textarea
        ref={textareaRef}
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-y border-0 bg-white px-3.5 py-3 text-sm leading-6 text-ink placeholder:text-muted/70 focus:outline-none"
      />
    </div>
  );
}

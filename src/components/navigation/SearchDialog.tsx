"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { SearchEntry } from "@/types/site";
import Icon from "@/components/ui/Icon";
import { field, iconButton } from "@/lib/styles";

export default function SearchDialog({
  searchIndex,
}: {
  searchIndex: SearchEntry[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const searchResults = normalized
    ? searchIndex.filter((item) => {
        const searchableText = [
          item.label,
          item.href,
          item.keywords,
          item.content,
        ]
          .join(" ")
          .toLowerCase();

        return normalized
          .split(/\s+/)
          .every((word) => searchableText.includes(word));
      })
    : [];

  function closeModal() {
    dialog.current?.close();
  }

  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-label="Search the website"
        title="Search"
        className={`${iconButton} text-forest hover:bg-mist`}
        onClick={() => dialog.current?.showModal()}
      >
        <Icon name="search" size={21} />
      </button>

      <dialog
        ref={dialog}
        onClose={() => {
          setQuery("");
          trigger.current?.focus();
        }}
        aria-labelledby="search-title"
        className="m-auto max-h-[80dvh] w-[calc(100%-32px)] max-w-xl overflow-y-auto rounded-card border border-rule bg-white p-5 text-ink shadow-card backdrop:bg-forest/65 sm:p-8"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="search-title" className="text-section-title font-bold">
            Search this website
          </h2>
          <button
            type="button"
            className={`${iconButton} hover:bg-mist`}
            aria-label="Close search"
            onClick={closeModal}
          >
            <Icon name="close" />
          </button>
        </div>
        <label className="grid gap-2 text-label font-semibold">
          Search by topic
          <input
            autoFocus
            className={field}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try “branch” or “chemical”"
          />
        </label>
        <div className="mt-4" aria-live="polite">
          {!normalized ? (
            <p className="text-label text-muted">
              Find sectors, services, notices and more.
            </p>
          ) : searchResults.length ? (
            <ul>
              {searchResults.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link
                    className="flex min-h-11 items-center justify-between border-b border-rule text-label font-semibold text-union hover:underline"
                    href={item.href}
                    onClick={closeModal}
                  >
                    {item.label}
                    <Icon name="arrow" size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-label text-muted">
              No results found. Try a shorter or different search.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}

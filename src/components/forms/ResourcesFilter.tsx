"use client";

import { useState } from "react";
import type { NoticeItem } from "@/types/site";
import NoticeList from "@/components/sections/NoticeList";
import { field, panel } from "@/lib/styles";

export default function ResourcesFilter({ notices }: { notices: NoticeItem[] }) {
  const [filter, setFilter] = useState("");
  const items = notices.filter((notice) => !filter || notice.type === filter);

  return (
    <div data-reveal-card className={panel}>
      <label className="grid max-w-xs gap-2 text-label font-semibold">
        Document type
        <select
          className={field}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="">All document types</option>
          {notices.map((item) => (
            <option key={item.type}>{item.type}</option>
          ))}
        </select>
      </label>
      <p aria-live="polite" className="mt-4 text-label text-muted">
        No files are published. Showing {items.length}{" "}
        {items.length === 1 ? "placeholder" : "placeholders"} for this filter.
      </p>
      <NoticeList items={items} />
    </div>
  );
}

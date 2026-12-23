import type { NoticeItem } from "@/types/site";
import Icon from "@/components/ui/Icon";

export default function NoticeList({ items }: { items: NoticeItem[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((notice) => (
        <li key={notice.type} className="flex items-start gap-3 py-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-control bg-mist text-union">
            <Icon name="files" size={19} />
          </span>
          <div>
            <p className="text-caption font-bold uppercase tracking-wider text-union">
              {notice.type}
            </p>
            <h3 className="mt-1 text-body font-bold leading-tight">
              {notice.title}
            </h3>
            <p className="mt-1 text-label text-muted">
              {notice.date} · File not available
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

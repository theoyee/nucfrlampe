import { wrap } from "@/lib/styles";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${wrap} flex min-h-[45vh] items-center justify-center py-16`}
    >
      <div className="flex items-center gap-3 text-label font-semibold text-union">
        <span
          aria-hidden="true"
          className="size-5 animate-spin rounded-full border-2 border-mist border-t-union"
        />
        Loading page...
      </div>
    </div>
  );
}

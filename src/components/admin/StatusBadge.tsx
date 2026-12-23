"use client";

const STATUS_STYLES: Record<string, string> = {
  published: "border-union/25 bg-mist text-union",
  active: "border-union/25 bg-mist text-union",
  accepted: "border-union/25 bg-mist text-union",
  draft: "border-rule bg-paper text-muted",
  pending: "border-[#c78b1b]/30 bg-[#fef8eb] text-[#8a5b00]",
  scheduled: "border-[#1d5e8a]/25 bg-[#eef5fa] text-[#174d73]",
  invited: "border-[#1d5e8a]/25 bg-[#eef5fa] text-[#174d73]",
  archived: "border-rule bg-[#eff1ef] text-ink/70",
  suspended: "border-urgent/25 bg-[#fdf2f2] text-urgent",
  revoked: "border-urgent/25 bg-[#fdf2f2] text-urgent",
  expired: "border-rule bg-[#eff1ef] text-muted",
};

export default function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const classes = STATUS_STYLES[key] || "border-rule bg-paper text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${classes}`}
    >
      {status}
    </span>
  );
}

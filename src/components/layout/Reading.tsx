import type { ReactNode } from "react";
import { wrap } from "@/lib/styles";

export default function Reading({
  children,
  maxWidth = "70%",
}: {
  children: ReactNode;
  maxWidth?: number | string;
}) {
  return (
    <div className={`${wrap} py-9 sm:py-12`}>
      <div className="grid gap-5 w-full" style={{ maxWidth }}>
        {children}
      </div>
    </div>
  );
}

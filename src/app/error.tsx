"use client";

import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Icon from "@/components/ui/Icon";
import { outline, panel, primary } from "@/lib/styles";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <PageIntro
        title="Something went wrong"
        label="Website help"
        copy="We could not load this page right now. Please try again or return to the homepage."
      />
      <Reading>
        <div className={panel}>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={reset} className={primary}>
              Try again
            </button>
            <Link href="/" className={outline}>
              Go to the homepage
              <Icon name="arrow" size={17} />
            </Link>
          </div>
        </div>
      </Reading>
    </>
  );
}

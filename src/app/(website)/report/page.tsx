import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { danger, outline, panel } from "@/lib/styles";

export const metadata: Metadata = buildMetadata({
  title: "Report a workplace issue",
  description:
    "Find guidance on how and where to raise a workplace concern with NUCFRLANMPE.",
  path: "/report/",
});

export default function ReportPage() {
  return (
    <>
      <PageIntro
        title="Report a workplace issue"
        label="Workplace support"
        copy="Find out where to raise a workplace concern."
      />
      <Reading>
        <article data-reveal-card className={panel}>
          <h2 className="text-card-title font-bold">Before you report</h2>
          <p className="mt-2 text-body leading-relaxed text-muted">
            If anyone is in immediate danger, follow your workplace emergency
            procedures. This website does not receive reports. Do not enter
            sensitive personal or workplace details here.
          </p>
          <p className="mt-4 border-l-4 border-urgent pl-3 text-body font-semibold">
            [PLACEHOLDER] Approved reporting channel and instructions.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/branches/" className={danger}>
              Find my branch
              <Icon name="arrow" size={17} />
            </Link>
            <Link href="/contact/" className={outline}>
              Secretariat contact information
            </Link>
          </div>
        </article>
      </Reading>
    </>
  );
}

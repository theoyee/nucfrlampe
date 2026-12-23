import Link from "next/link";
import type { NavItem } from "@/types/site";
import Brand from "@/components/navigation/Brand";
import Icon from "@/components/ui/Icon";
import { wrap } from "@/lib/styles";
import { secretariatAddress, unionMotto, unionName, unionShortName } from "@/data/site";

export default function Footer({
  nav,
  settings = {},
}: {
  nav: NavItem[];
  settings?: Record<string, string>;
}) {
  const footerLine =
    settings.footer_tagline?.trim() || `${unionShortName} · ${unionMotto}`;
  const customAddress = settings.office_address?.trim();
  return (
    <footer className="bg-forest text-white">
      <div className={`${wrap} grid gap-8 py-10 sm:py-12 lg:grid-cols-12`}>
        <div className="lg:col-span-4">
          <Brand inverse />
          <p className="mt-4 max-w-sm text-label leading-relaxed text-[#c4d9cf]">
            {unionName}
          </p>
        </div>
        <nav aria-label="Footer sitemap" className="lg:col-span-5">
          <h2 className="mb-2 text-body font-bold">Explore the website</h2>
          <div className="grid grid-cols-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-11 items-center pr-2 text-label text-[#d7e9df] hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <div className="lg:col-span-3">
          <h2 className="mb-2 text-body font-bold">National Secretariat</h2>
          <p className="text-label leading-relaxed text-[#d7e9df]">
            {customAddress ? (
              customAddress
            ) : (
              <>
                {secretariatAddress.lines[0]}
                <br />
                {secretariatAddress.lines[1]}
              </>
            )}
          </p>
          <Link
            className="inline-flex min-h-11 items-center gap-2 text-label font-semibold underline underline-offset-4"
            href="/contact/"
          >
            Contact the union
            <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
      <div className="border-t border-white/20">
        <div
          className={`${wrap} flex flex-wrap items-center justify-between gap-x-4 py-2 text-label text-[#d7e9df]`}
        >
          <p>{footerLine}</p>
          <div className="flex gap-5">
            <Link
              className="inline-flex min-h-11 items-center hover:underline"
              href="/accessibility/"
            >
              Accessibility
            </Link>
            <Link
              className="inline-flex min-h-11 items-center hover:underline"
              href="/privacy/"
            >
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

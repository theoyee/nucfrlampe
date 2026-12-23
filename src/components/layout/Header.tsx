"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Mail } from "lucide-react";
import { siFacebook, siX, siInstagram, siYoutube } from "simple-icons";
import type { NavItem, SearchEntry } from "@/types/site";
import Brand from "@/components/navigation/Brand";
import SearchDialog from "@/components/navigation/SearchDialog";
import Icon from "@/components/ui/Icon";
import { iconButton, wrap } from "@/lib/styles";
import { isActiveNavPath } from "@/lib/utils";

const socialLinks = [
  { name: "Facebook", href: "#", icon: siFacebook },
  { name: "X", href: "#", icon: siX },
  { name: "YouTube", href: "#", icon: siYoutube },
  { name: "Instagram", href: "#", icon: siInstagram },
];

export default function Header({
  nav,
  searchIndex,
  settings = {},
}: {
  nav: NavItem[];
  searchIndex: SearchEntry[];
  settings?: Record<string, string>;
}) {
  const pathname = usePathname() || "/";
  const [menu, setMenu] = useState(false);

  const phoneDisplay = settings.contact_phone?.trim() || "+234-XXX-XXX-XXXX";
  const phoneHref = settings.contact_phone?.trim()
    ? `tel:${settings.contact_phone.replace(/[^\d+]/g, "")}`
    : "tel:+234XXXXXXXXXX";
  const emailDisplay = settings.contact_email?.trim() || "info@nucfrlanmpe.org";
  const resolvedSocialLinks = socialLinks.map((item) => {
    const key = `social_${item.name.toLowerCase()}`;
    const value = settings[key]?.trim();
    return { ...item, href: value || item.href };
  });

  const navLinks = nav.map((item) => {
    const current = isActiveNavPath(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={current ? "page" : undefined}
        onClick={() => setMenu(false)}
        className={`inline-flex min-h-11 items-center rounded-control px-2 text-label font-semibold hover:bg-mist hover:text-union ${
          current ? "text-union" : "text-ink"
        }`}
      >
        {item.label}
      </Link>
    );
  });

  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-2 z-60 -translate-y-24 rounded-control bg-white px-4 py-3 font-semibold text-forest focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#04281a15]">
        <div className="bg-urgent/90 text-mist">
          <div
            className={`${wrap} flex min-h-11 items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2 text-label font-medium">
              <span className="inline-flex flex-wrap items-center gap-7 text-xs max-md:hidden">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Call us: {phoneDisplay}</span>
                </a>

                <a
                  href={`mailto:${emailDisplay}`}
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Email: {emailDisplay}</span>
                </a>
              </span>
            </div>
            <div className="text-white">
              <div className="ml-auto flex items-center justify-between gap-x-5">
                <div className="flex items-center gap-2">
                  {resolvedSocialLinks.map(({ name, href, icon }) => (
                    <a
                      key={name}
                      href={href}
                      aria-label={name}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#D71920] transition-all duration-200 hover:bg-white"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4 fill-white transition-colors duration-200 group-hover:fill-[#087A35]"
                        aria-hidden="true"
                      >
                        <path d={icon.path} />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          className={`${wrap} flex min-h-[72px] items-center justify-between gap-2 lg:gap-4`}
        >
          <Brand />
          <nav
            aria-label="Main navigation"
            className="hidden items-center justify-center gap-0.5 min-[1100px]:flex xl:gap-2"
          >
            {navLinks}
          </nav>
          <div className="flex items-center gap-0.5 sm:gap-2">
            <SearchDialog searchIndex={searchIndex} />
            <button
              type="button"
              aria-expanded={menu}
              aria-controls="mobile-nav"
              aria-label={menu ? "Close menu" : "Open menu"}
              className={`${iconButton} text-forest hover:bg-mist min-[1100px]:hidden`}
              onClick={() => setMenu(!menu)}
            >
              <Icon name={menu ? "close" : "menu"} size={22} />
            </button>
          </div>
        </div>
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          hidden={!menu}
          className="max-h-[65dvh] overflow-y-auto border-t border-rule bg-white px-4 py-2 min-[1100px]:hidden"
        >
          <div className="mx-auto grid max-w-site">{navLinks}</div>
        </nav>
      </header>
    </>
  );
}

"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function ScrollReveal({ children }: { children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || "/";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-reveal-card]").forEach((el) => {
          gsap.from(el, {
            y: 32,
            opacity: 0,
            duration: 0.65,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        gsap.utils
          .toArray<HTMLElement>("[data-reveal-group]")
          .forEach((group) => {
            const items = group.querySelectorAll("[data-reveal-item]");
            if (!items.length) return;
            gsap.from(items, {
              y: 20,
              opacity: 0,
              duration: 0.55,
              stagger: 0.09,
              ease: "power2.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: group,
                start: "top 85%",
                once: true,
              },
            });
          });
      });

      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: [pathname] },
  );

  return <div ref={scopeRef}>{children}</div>;
}

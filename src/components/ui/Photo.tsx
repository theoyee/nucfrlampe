"use client";

import { useState } from "react";
import Image from "next/image";
import Icon from "./Icon";

export default function Photo({
  src,
  alt,
  eager = false,
  position = "center 30%",
  sizes = "100vw",
}: {
  src: string;
  alt: string;
  eager?: boolean;
  position?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-[#224835] text-white">
        <span className="flex items-center gap-2 rounded-control bg-forest px-3 py-2 text-label">
          <Icon name="image" />
          Photo unavailable
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={eager}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="object-cover"
      style={{
        objectPosition: position,
      }}
    />
  );
}

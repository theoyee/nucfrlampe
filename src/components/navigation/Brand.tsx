import Link from "next/link";
import Image from "next/image";

export default function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="NUCFRLANMPE home"
      className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-control"
    >
      <span
        className={`relative grid size-10 shrink-0 place-items-center overflow-hidden ${
          inverse
            ? "border-white/50 text-white"
            : "border-union/45 bg-mist text-union"
        }`}
      >
        <Image
          src={inverse ? "/logo.webp" : "/logo.jpg"}
          alt="NUCFRLANMPE official logo"
          width={40}
          height={40}
          referrerPolicy="no-referrer"
          className="size-full object-contain"
        />
      </span>
      <span className="grid">
        <strong className="font-display text-[19px] leading-none tracking-[-0.035em]">
          NUCFRLANMPE
        </strong>
        <span
          className={`mt-1 text-[12px] leading-none ${
            inverse ? "text-[#c4d9cf]" : "text-muted"
          }`}
        >
          Peace and Labour Justice
        </span>
      </span>
    </Link>
  );
}

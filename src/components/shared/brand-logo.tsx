import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  size = "md",
  className,
}: {
  href?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const heights = {
    sm: "h-10",
    md: "h-12",
    lg: "h-16",
  };

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/fixtrack-logo.jpg"
      alt="FixTrack AI — Citizen Infrastructure"
      className={cn(heights[size], "w-auto max-w-[230px] object-contain select-none", className)}
    />
  );

  if (!href) return img;

  return (
    <Link href={href} className="inline-flex items-center shrink-0">
      {img}
    </Link>
  );
}

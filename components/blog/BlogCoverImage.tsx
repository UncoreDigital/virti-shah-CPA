import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

function canUseNextImage(src: string): boolean {
  if (src.startsWith("/")) {
    return true;
  }

  try {
    const url = new URL(src);
    if (url.protocol !== "https:") {
      return false;
    }
    if (url.hostname.endsWith(".supabase.co")) {
      return true;
    }
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (configured) {
      return url.hostname === new URL(configured).hostname;
    }
    return false;
  } catch {
    return false;
  }
}

export default function BlogCoverImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn(
          "relative w-full h-full bg-gradient-navy flex items-center justify-center overflow-hidden",
          className
        )}
      >
        <div className="absolute inset-0 bg-dot-grid opacity-20" />
        <div className="relative z-10 flex flex-col items-center gap-2 text-primary-foreground/70">
          <BookOpen className="w-8 h-8 text-gold-light" />
          <span className="font-inter text-[11px] font-semibold uppercase tracking-widest">
            Virti Shah CPA
          </span>
        </div>
      </div>
    );
  }

  if (canUseNextImage(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      className={cn("w-full h-full object-cover", className)}
    />
  );
}

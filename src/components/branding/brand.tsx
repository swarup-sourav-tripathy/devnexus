import Link from "next/link";
import { Code } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  className?: string;
}

export function Brand({
  href = "/",
  className,
}: BrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5",
        className,
      )}
    >
      <span
        className="flex h-9 w-9 items-center
          justify-center rounded-lg bg-primary
          text-primary-foreground"
      >
        <Code className="h-5 w-5" />
      </span>

      <span className="text-xl font-bold tracking-tight">
        Dev<span className="text-primary">Nexus</span>
      </span>
    </Link>
  );
}

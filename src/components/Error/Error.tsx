import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  status?: string;
  errorMessage?: string;
  errorDetails?: string;
  actionHref?: string;
  actionLabel?: string;
}

export default function ErrorPage({
  status,
  errorMessage = "Something went wrong",
  errorDetails = "Please try again later.",
  actionHref = "/",
  actionLabel = "Back to home",
}: ErrorPageProps) {
  return (
    <main
      className="flex min-h-dvh items-center
        justify-center px-6 py-12"
    >
      <div className="w-full max-w-md text-center">
        <div
          className="mx-auto flex h-16 w-16 items-center
            justify-center rounded-2xl bg-accent
            text-accent-foreground"
        >
          <AlertCircle className="h-8 w-8" />
        </div>

        {status && (
          <p className="mt-6 text-sm font-semibold text-primary">
            {status}
          </p>
        )}

        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          {errorMessage}
        </h1>

        <p className="mt-4 leading-relaxed text-muted-foreground">
          {errorDetails}
        </p>

        <Button asChild className="mt-8">
          <Link href={actionHref}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {actionLabel}
          </Link>
        </Button>
      </div>
    </main>
  );
}

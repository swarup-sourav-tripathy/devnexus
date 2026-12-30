"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";

import {
  Copy,
  Check,
  Share2,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

const InlineShareButtons = dynamic(
  () =>
    import("sharethis-reactjs").then(
      (module) => module.InlineShareButtons,
    ),
  { ssr: false },
);

interface ShareBtnProps {
  url: string;
  title: string;
  description: string;
}

function subscribeToShareSupport() {
  return () => {};
}

function getShareSupport() {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  );
}

function getServerShareSupport() {
  return false;
}

export default function ShareBtn({
  url,
  title,
  description,
}: ShareBtnProps) {
  const { toast } = useToast();

  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(
    subscribeToShareSupport,
    getShareSupport,
    getServerShareSupport,
  );

  useEffect(() => {
    if (!copied) return;

    const timeout = window.setTimeout(
      () => setCopied(false),
      2000,
    );

    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);

      setCopied(true);

      toast({
        title: "Link copied",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to copy",
        description: "Select and copy the link manually.",
      });
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({
        title,
        text: description,
        url,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "AbortError"
      ) {
        return;
      }

      toast({
        variant: "destructive",
        title: "Unable to share",
      });
    }
  }

  return (
    <div className="space-y-5">
      <InlineShareButtons
        config={{
          alignment: "center",
          color: "social",
          enabled: true,
          font_size: 14,
          labels: null,
          language: "en",
          networks: [
            "whatsapp",
            "linkedin",
            "facebook",
            "twitter",
          ],
          padding: 10,
          radius: 6,
          show_total: false,
          size: 40,
          url,
          title,
          description,
        }}
      />

      <div className="flex items-center gap-2">
        <Input
          value={url}
          readOnly
          aria-label="Shareable link"
          onFocus={(event) =>
            event.currentTarget.select()
          }
          className="min-w-0"
        />

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Copy link"
          onClick={copyLink}
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>

      {canShare && (
        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={nativeShare}
        >
          <Share2 className="h-4 w-4" />
          More sharing options
        </Button>
      )}
    </div>
  );
}

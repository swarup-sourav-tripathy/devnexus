"use client";

import { useState } from "react";

import { FontAwesomeIcon } from
  "@fortawesome/react-fontawesome";

import { faGithub } from
  "@fortawesome/free-brands-svg-icons";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useToast } from "@/components/ui/use-toast";

import {
  signInWithGithub,
} from "@/app/server/auth/actions";

export default function GithubOAuthButton() {
  const [loading, setLoading] = useState(false);

  const { toast } = useToast();

  async function handleGithubSignIn() {
    if (loading) return;

    setLoading(true);

    try {
      const response = await signInWithGithub();

      if (!response.success) {
        toast({
          variant: "destructive",
          title: "Authentication failed",
          description: response.message,
        });

        setLoading(false);

        return;
      }

      window.location.assign(response.url);
    } catch {
      toast({
        variant: "destructive",
        title: "Authentication failed",
        description: "Please try again.",
      });

      setLoading(false);
    }
  }

  return (
  <div className="w-full space-y-4">
    <div className="flex items-center gap-3">
      <div className="h-px flex-1 bg-border" />

      <span className="text-xs text-muted-foreground">
        Or continue with
      </span>

      <div className="h-px flex-1 bg-border" />
    </div>

    <Button
      type="button"
      variant="outline"
      disabled={loading}
      onClick={handleGithubSignIn}
      aria-busy={loading}
      className="h-12 w-full gap-3 rounded-xl
        bg-background font-medium
        transition-colors hover:border-primary/40
        motion-safe:active:scale-[0.98]"
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <FontAwesomeIcon
          icon={faGithub}
          className="h-5 w-5"
        />
      )}

      {loading
        ? "Connecting to GitHub..."
        : "Continue with GitHub"}
    </Button>
  </div>
);
}

"use client";

import {
  UserPlus,
  UserCheck,
  Loader2,
} from "lucide-react";

import {
  useFollowUser,
} from "@/hooks/mutations/useProfileMutations";

import { useAuth } from "@/providers/auth-provider";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import { ApiError } from "@/lib/api-client";

interface FollowButtonProps {
  profileId: string;
  following: boolean;
}

export default function FollowButton({
  profileId,
  following,
}: FollowButtonProps) {
  const { user, isReady } = useAuth();

  const { toast } = useToast();

  const mutation = useFollowUser();

  if (
    !isReady ||
    !user ||
    user.id === profileId
  ) {
    return null;
  }

  async function handleFollow() {
    if (mutation.isPending) return;

    try {
      await mutation.mutateAsync({
        id: profileId,
        following: !following,
      });
    } catch (error) {
      toast({
        variant: "destructive",

        title: following
          ? "Unable to unfollow"
          : "Unable to follow",

        description:
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
            ? error.message
            : "Please try again later.",
      });
    }
  }

  return (
    <Button
      type="button"
      variant={following ? "outline" : "default"}
      disabled={mutation.isPending}
      onClick={() => void handleFollow()}
      aria-pressed={following}
      className="gap-2"
    >
      {mutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : following ? (
        <UserCheck className="h-4 w-4" />
      ) : (
        <UserPlus className="h-4 w-4" />
      )}

      {following ? "Following" : "Follow"}
    </Button>
  );
}

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import { getInitials } from "@/helper/getInitials";
import { cn } from "@/lib/utils";

import type { FeedAuthor } from "@/types/api";

interface ProfileAvatarProps {
  profile: FeedAuthor;
  className?: string;
}

export default function ProfileAvatar({
  profile,
  className,
}: ProfileAvatarProps) {
  return (
    <Avatar className={cn("h-12 w-12", className)}>
      {profile.avatarUrl && (
        <AvatarImage
          src={profile.avatarUrl}
          alt={profile.displayName}
        />
      )}

      <AvatarFallback
        className="
          bg-primary/10 font-semibold
          text-primary
        "
      >
        {getInitials(
          profile.displayName,
          profile.username,
        )}
      </AvatarFallback>
    </Avatar>
  );
}

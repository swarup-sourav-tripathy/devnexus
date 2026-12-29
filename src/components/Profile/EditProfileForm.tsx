"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Loader2,
  Plus,
  X,
} from "lucide-react";

import { useAuth } from "@/providers/auth-provider";

import {
  useUpdateProfile,
} from "@/hooks/mutations/useProfileMutations";

import {
  communityProfileUpdateSchema,
} from "@/validation/user.validation";

import {
  VALIDATION_LIMITS,
  tagSchema,
} from "@/validation/common.validation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { useToast } from "@/components/ui/use-toast";
import { ApiError } from "@/lib/api-client";

import type { Profile } from "@/types/api";

import ProfileAvatar from "./ProfileAvatar";

const socialFields = [
  {
    key: "linkedinUrl",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/in/username",
  },
  {
    key: "websiteUrl",
    label: "Website",
    placeholder: "https://example.com",
  },
  {
    key: "twitterUrl",
    label: "X / Twitter",
    placeholder: "https://x.com/username",
  },
] as const;

export default function EditProfileForm({
  profile,
}: {
  profile: Profile;
}) {
  const router = useRouter();

  const { user, isReady } = useAuth();

  const { toast } = useToast();

  const mutation = useUpdateProfile();

  const submitLock = useRef(false);

  const [fields, setFields] = useState({
    displayName: profile.displayName,
    bio: profile.bio ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
    websiteUrl: profile.websiteUrl ?? "",
    twitterUrl: profile.twitterUrl ?? "",
  });

  const [tags, setTags] = useState(
    () => [...profile.tags],
  );

  const [tagText, setTagText] = useState("");

  const [error, setError] = useState("");

  const pending = mutation.isPending;

  const destination = `/users/${profile.id}`;

  function changeField(
    key: keyof typeof fields,
    value: string,
  ) {
    setFields((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  }

  function addTag() {
    setError("");

    const result = tagSchema.safeParse(tagText);

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
          "Invalid technology tag",
      );

      return;
    }

    if (tags.includes(result.data)) {
      setError("This technology is already added.");
      return;
    }

    if (
      tags.length >=
      VALIDATION_LIMITS.profileTags
    ) {
      setError("Maximum interest limit reached.");
      return;
    }

    setTags((previous) => [
      ...previous,
      result.data,
    ]);

    setTagText("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitLock.current || pending) {
      return;
    }

    setError("");

    if (tagText.trim()) {
      setError(
        "Add or clear the unfinished technology tag.",
      );

      return;
    }

    const result =
      communityProfileUpdateSchema.safeParse({
        displayName: fields.displayName,

        bio: fields.bio,

        tags,

        linkedinUrl:
          fields.linkedinUrl.trim() || null,

        websiteUrl:
          fields.websiteUrl.trim() || null,

        twitterUrl:
          fields.twitterUrl.trim() || null,
      });

    if (!result.success) {
      const issue = result.error.issues[0];

      setError(
        issue
          ? `${issue.path.join(".") || "Profile"}: ${issue.message}`
          : "Invalid profile information.",
      );

      return;
    }

    submitLock.current = true;

    try {
      await mutation.mutateAsync(result.data);

      toast({
        title: "Profile updated",
        description:
          "Your profile has been saved successfully.",
      });

      router.replace(destination);

      // Refresh server-rendered viewer information,
      // including the navbar.
      router.refresh();
    } catch (error) {
      setError(
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
          ? error.message
          : "Unable to save your profile. Please try again.",
      );
    } finally {
      submitLock.current = false;
    }
  }

  if (!isReady) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (user?.id !== profile.id) {
    return (
      <div className="p-8 text-center">
        Your session has changed. Please sign in again.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <Button
        variant="ghost"
        className="-ml-2 gap-2"
        asChild
      >
        <Link href={destination}>
          <ArrowLeft className="h-4 w-4" />

          Back to profile
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold tracking-tight">
        Edit profile
      </h1>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <div className="space-y-5">
          <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-7">
            <h2 className="text-base font-semibold">
              Public profile
            </h2>

          <div className="flex items-center gap-4">
            <ProfileAvatar
              profile={profile}
              className="h-20 w-20 text-xl"
            />

            <div>
              <p className="font-semibold">
                {profile.displayName}
              </p>

              <p className="text-sm text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="display-name">
              Display name
            </Label>

            <Input
              id="display-name"
              value={fields.displayName}
              disabled={pending}
              onChange={(event) =>
                changeField(
                  "displayName",
                  event.target.value,
                )
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">
              Username
            </Label>

            <Input
              id="username"
              value={profile.username}
              readOnly
              className="bg-muted/50"
            />

            <p className="text-xs text-muted-foreground">
              Your username is currently fixed.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">
              Bio
            </Label>

            <Textarea
              id="bio"
              rows={5}
              maxLength={500}
              disabled={pending}
              value={fields.bio}
              placeholder="Tell the developer community about yourself..."
              onChange={(event) =>
                changeField(
                  "bio",
                  event.target.value,
                )
              }
            />

            <p className="text-right text-xs text-muted-foreground">
              {fields.bio.length} / 500
            </p>
          </div>

          </section>

          <section
            id="technology-interests"
            className="scroll-mt-24 space-y-4 rounded-xl border bg-card p-5 sm:p-7"
          >
            <h2 className="font-semibold">
              Technology interests
            </h2>

            <p className="text-sm text-muted-foreground">
              Add technologies that interest you.
              These help personalize your community feed.
            </p>

            <div className="flex gap-2">
              <Input
                aria-label="Technology interest"
                placeholder="e.g. next.js"
                value={tagText}
                maxLength={35}
                disabled={pending}
                onChange={(event) => {
                  setTagText(event.target.value);
                  setError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addTag();
                  }
                }}
              />

              <Button
                type="button"
                variant="outline"
                disabled={
                  pending ||
                  !tagText.trim() ||
                  tags.length >=
                    VALIDATION_LIMITS.profileTags
                }
                onClick={addTag}
              >
                <Plus className="mr-1 h-4 w-4" />
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="
                    inline-flex items-center gap-2
                    rounded-md border bg-muted/50
                    px-3 py-1.5 text-xs
                  "
                >
                  #{tag}

                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`Remove ${tag}`}
                    className="hover:text-destructive"
                    onClick={() => {
                      setTags((previous) =>
                        previous.filter(
                          (value) => value !== tag,
                        ),
                      );

                      setError("");
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              {tags.length} / {VALIDATION_LIMITS.profileTags} interests
            </p>
          </section>

          <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-7">
            <h2 className="font-semibold">
              Social links
            </h2>

            {socialFields.map((field) => (
              <div
                key={field.key}
                className="space-y-2"
              >
                <Label htmlFor={field.key}>
                  {field.label}
                </Label>

                <Input
                  id={field.key}
                  type="url"
                  disabled={pending}
                  value={fields[field.key]}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    changeField(
                      field.key,
                      event.target.value,
                    )
                  }
                />
              </div>
            ))}
          </section>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() =>
              router.replace(destination)
            }
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={pending}
            className="gap-2"
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />

                Saving...
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

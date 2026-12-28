import "server-only";

import {
  notFound,
  redirect,
} from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  findQuestionById,
} from "@/app/server/services/question.service";

import {
  findPostById,
} from "@/app/server/services/post.service";

import {
  ApiError,
} from "@/app/server/utils/api-error";

import { idSchema } from "@/validation/common.validation";

import type {
  ContentTarget,
  Question,
  Post,
} from "@/types/api";

import CreateContent from "./CreateContent";

interface EditContentProps {
  id: string;
  targetType: ContentTarget["targetType"];
}

export default async function EditContent({
  id,
  targetType,
}: EditContentProps) {
  const viewer = await getCommunityViewer();

  const result = idSchema.safeParse(id);

  if (!result.success) {
    notFound();
  }

  const targetId = result.data;

  let content: Question | Post;

  try {
    content =
      targetType === "question"
        ? await findQuestionById(
            targetId,
            viewer.id,
          )
        : await findPostById(
            targetId,
            viewer.id,
          );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404
    ) {
      notFound();
    }

    throw error;
  }

  if (content.authorId !== viewer.id) {
    redirect(
      targetType === "question"
        ? `/questions/${targetId}`
        : `/posts/${targetId}`,
    );
  }

  return (
    <CreateContent
      viewer={{
        id: viewer.id,
        username: viewer.username,
        displayName: viewer.displayName,
        avatarUrl: viewer.avatarUrl,
      }}
      editing={content}
    />
  );
}

import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  updateComment,
  deleteComment,
} from "@/app/server/services/comment.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
} from "@/app/server/utils/validation";

import {
  idParamsSchema,
} from "@/validation/common.validation";

import {
  updateCommentSchema,
} from "@/validation/comment.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "commentWrite",
    );

    if (blocked) return blocked;

    const { id } = validate(
      idParamsSchema,
      await context.params,
    );

    const input = await validateBody(
      request,
      updateCommentSchema,
    );

    const comment = await updateComment(
      id,
      user.id,
      input,
    );

    return apiResponse(comment);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "commentWrite",
    );

    if (blocked) return blocked;

    const { id } = validate(
      idParamsSchema,
      await context.params,
    );

    await deleteComment(
      id,
      user.id,
    );

    return new Response(null, {
      status: 204,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

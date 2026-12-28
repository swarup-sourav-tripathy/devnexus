import { requireUser } from "@/app/server/auth/require-user";

import {
  setCommentVote,
} from "@/app/server/services/comment.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
} from "@/app/server/utils/validation";

import { idParamsSchema } from "@/validation/common.validation";

import { voteCommentSchema } from "@/validation/comment.validation";

import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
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
      voteCommentSchema,
    );

    return apiResponse(
      await setCommentVote(
        id,
        user.id,
        input.vote,
      ),
    );
  } catch (error) {
    return handleApiError(error);
  }
}

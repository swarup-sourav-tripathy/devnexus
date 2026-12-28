import { requireUser } from "@/app/server/auth/require-user";

import {
  setCommentPinned,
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

import { pinCommentSchema } from "@/validation/comment.validation";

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
      pinCommentSchema,
    );

    return apiResponse(
      await setCommentPinned(
        id,
        user.id,
        input.pinned,
      ),
    );
  } catch (error) {
    return handleApiError(error);
  }
}

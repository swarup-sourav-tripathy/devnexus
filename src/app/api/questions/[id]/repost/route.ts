import { requireUser } from "@/app/server/auth/require-user";

import { setRepost } from "@/app/server/services/repost.service";

import {
  ApiError,
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import { validateBody } from "@/app/server/utils/validation";

import { limitUserRequest } from "@/app/server/utils/rate-limit";

import {
  setRepostSchema,
  repostParamsSchema,
} from "@/validation/repost.validation";

type Context = {
  params: Promise<{ id: string }>;
};

export async function PUT(
  request: Request,
  context: Context,
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "repost",
    );

    if (blocked) return blocked;

    const params = repostParamsSchema.safeParse(
      await context.params,
    );

    if (!params.success) {
      throw new ApiError(
        400,
        "Invalid question ID",
        "INVALID_ID",
      );
    }

    const input = await validateBody(
      request,
      setRepostSchema,
    );

    const result = await setRepost(
      user.id,
      "question",
      params.data.id,
      input.reposted,
    );

    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

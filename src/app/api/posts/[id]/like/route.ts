import { requireUser } from "@/app/server/auth/require-user";

import {
  setPostLikeStatus,
} from "@/app/server/services/post.service";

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
  likePostSchema,
} from "@/validation/post.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "like",
    );

    if (blocked) return blocked;

    const { id } = validate(idParamsSchema, await context.params);
    const { liked } = await validateBody(request, likePostSchema);
    const post = await setPostLikeStatus(id, user.id, liked);
    return apiResponse(post);
  } catch (error) {
    return handleApiError(error);
  }
}

import { requireUser } from "@/app/server/auth/require-user";

import { setFollowStatus } from "@/app/server/services/profile.sevice";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
} from "@/app/server/utils/validation";

import {
  profileParamsSchema,
  followUserSchema,
} from "@/validation/user.validation";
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
      "follow",
    );

    if (blocked) return blocked;

    const { id } = validate(
      profileParamsSchema,
      await context.params,
    );

    const { following } = await validateBody(
      request,
      followUserSchema,
    );

    const result = await setFollowStatus(
      user.id,
      id,
      following,
    );

    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

import { requireUser } from "@/app/server/auth/require-user";

import { listFollowers } from "@/app/server/services/profile.sevice";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateQuery,
} from "@/app/server/utils/validation";

import {
  profileParamsSchema,
  profilePaginationSchema,
} from "@/validation/user.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "read",
    );

    if (blocked) return blocked;

    const { id } = validate(
      profileParamsSchema,
      await context.params,
    );

    const filters = validateQuery(
      request,
      profilePaginationSchema,
    );

    const followers = await listFollowers(
      id,
      user.id,
      filters,
    );

    return apiResponse(followers);
  } catch (error) {
    return handleApiError(error);
  }
}

import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  listDeveloperRecommendations,
} from "@/app/server/services/developer-recommendation.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
} from "@/app/server/utils/validation";

import {
  developerRecommendationQuerySchema,
} from "@/validation/user.validation";

import {
  limitUserRequest,
} from "@/app/server/utils/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "read",
    );

    if (blocked) return blocked;

    const filters = validateQuery(
      request,
      developerRecommendationQuerySchema,
    );

    const recommendations =
      await listDeveloperRecommendations(
        user.id,
        filters,
      );

    const response = apiResponse(
      recommendations,
    );

    response.headers.set(
      "Cache-Control",
      "private, no-store",
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

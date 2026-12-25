import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  searchCommunity,
} from "@/app/server/services/search.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
} from "@/app/server/utils/validation";

import {
  searchSchema,
} from "@/validation/search.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "search",
    );

    if (blocked) return blocked;

    const filters = validateQuery(
      request,
      searchSchema,
    );

    const results = await searchCommunity(
      user.id,
      filters,
    );

    return apiResponse(results);
  } catch (error) {
    return handleApiError(error);
  }
}

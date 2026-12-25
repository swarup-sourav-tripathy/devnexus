import { requireUser } from "@/app/server/auth/require-user";

import { listProfiles } from "@/app/server/services/profile.sevice";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
} from "@/app/server/utils/validation";

import {
  profileListQuerySchema,
} from "@/validation/user.validation";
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
      profileListQuerySchema,
    );

    const profiles = await listProfiles(
      user.id,
      filters,
    );

    return apiResponse(profiles);
  } catch (error) {
    return handleApiError(error);
  }
}

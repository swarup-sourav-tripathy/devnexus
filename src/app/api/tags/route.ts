import { requireUser } from "@/app/server/auth/require-user";

import {
  listTags,
} from "@/app/server/services/tag.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
} from "@/app/server/utils/validation";

import {
  tagListQuerySchema,
} from "@/validation/user.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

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
      tagListQuerySchema,
    );

    const tags = await listTags(filters);

    return apiResponse(tags);
  } catch (error) {
    return handleApiError(error);
  }
}

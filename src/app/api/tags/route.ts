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

export async function GET(request: Request) {
  try {
    await requireUser();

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
import { requireUser } from "@/app/server/auth/require-user";

import { listFeed } from "@/app/server/services/feed.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import { validateQuery } from "@/app/server/utils/validation";

import { feedQuerySchema } from "@/validation/feed.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "feed",
    );

    if (blocked) return blocked;

    const filters = validateQuery(
      request,
      feedQuerySchema,
    );

    const feed = await listFeed(
      user.id,
      filters,
    );

    const response = apiResponse(feed);

    response.headers.set(
      "Cache-Control",
      "private, no-store",
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

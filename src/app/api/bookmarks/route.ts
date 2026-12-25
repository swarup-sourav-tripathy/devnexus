import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  listBookmarks,
  setBookmarkStatus,
} from "@/app/server/services/bookmark.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateBody,
  validateQuery,
} from "@/app/server/utils/validation";

import {
  bookmarkFiltersSchema,
  setBookmarkSchema,
} from "@/validation/bookmark.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const blocked = await limitUserRequest(
      user.id,
      "read",
    );
    if (blocked) return blocked;
    const filters = validateQuery(request, bookmarkFiltersSchema);
    const bookmarks = await listBookmarks(user.id, filters);
    return apiResponse(bookmarks);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const blocked = await limitUserRequest(
      user.id,
      "bookmark",
    );
    if (blocked) return blocked;
    const input = await validateBody(request, setBookmarkSchema);
    const result = await setBookmarkStatus(user.id, input);
    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

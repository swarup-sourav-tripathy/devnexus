import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  listComments,
  createComment,
} from "@/app/server/services/comment.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateBody,
  validateQuery,
} from "@/app/server/utils/validation";

import {
  commentFiltersSchema,
  createCommentSchema,
} from "@/validation/comment.validation";

export async function GET(request: Request) {
  try {
    await requireUser();

    const filters = validateQuery(
      request,
      commentFiltersSchema,
    );

    const comments = await listComments(
      filters,
    );

    return apiResponse(comments);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    const input = await validateBody(
      request,
      createCommentSchema,
    );

    const comment = await createComment(
      user.id,
      input,
    );

    return apiResponse(comment, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

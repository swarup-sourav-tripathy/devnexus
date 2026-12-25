import { requireUser } from "@/app/server/auth/require-user";

import {
  listPosts,
  createPost,
} from "@/app/server/services/post.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
  validateBody,
} from "@/app/server/utils/validation";

import {
  postFiltersSchema,
  communityCreatePostSchema,
} from "@/validation/post.validation";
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
      postFiltersSchema,
    );

    const posts = await listPosts(
      user.id,
      filters,
    );

    return apiResponse(posts);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "contentCreate",
    );

    if (blocked) return blocked;

    const input = await validateBody(
      request,
      communityCreatePostSchema,
    );

    const post = await createPost(
      user.id,
      input,
    );

    return apiResponse(post, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

import { requireUser } from "@/app/server/auth/require-user";

import {
  findPostById,
  updatePost,
  deletePost,
} from "@/app/server/services/post.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
} from "@/app/server/utils/validation";

import {
  idParamsSchema,
} from "@/validation/common.validation";

import {
  communityUpdatePostSchema,
} from "@/validation/post.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    const post = await findPostById(id, user.id);
    return apiResponse(post);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    const input = await validateBody(request, communityUpdatePostSchema);
    const post = await updatePost(id, user.id, input);
    return apiResponse(post);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    await deletePost(id, user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}

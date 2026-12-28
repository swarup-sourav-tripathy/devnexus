import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  findAnswerById,
  updateAnswer,
  deleteAnswer,
} from "@/app/server/services/answer.service";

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
  communityUpdateAnswerSchema,
} from "@/validation/answer.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "read",
    );

    if (blocked) return blocked;

    const { id } = validate(
      idParamsSchema,
      await context.params,
    );

    const answer = await findAnswerById(
      id,
      user.id,
    );

    return apiResponse(answer);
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
    const blocked = await limitUserRequest(
      user.id,
      "answerManage",
    );
    if (blocked) return blocked;
    const { id } = validate(idParamsSchema, await context.params);
    const input = await validateBody(request, communityUpdateAnswerSchema);
    const answer = await updateAnswer(id, user.id, input);
    return apiResponse(answer);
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
    const blocked = await limitUserRequest(
      user.id,
      "answerManage",
    );
    if (blocked) return blocked;
    const { id } = validate(idParamsSchema, await context.params);
    await deleteAnswer(id, user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleApiError(error);
  }
}

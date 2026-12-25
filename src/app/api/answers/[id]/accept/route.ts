import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  setAnswerAccepted,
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
  acceptAnswerSchema,
} from "@/validation/answer.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(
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
    const { accepted } = await validateBody(request, acceptAnswerSchema);
    const answer = await setAnswerAccepted(id, user.id, accepted);
    return apiResponse(answer);
  } catch (error) {
    return handleApiError(error);
  }
}

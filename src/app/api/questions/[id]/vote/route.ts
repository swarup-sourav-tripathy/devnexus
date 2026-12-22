import { requireUser } from "@/app/server/auth/require-user";

import {
  setQuestionVote,
} from "@/app/server/services/question.service";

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
  voteQuestionSchema,
} from "@/validation/question.validation";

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

    const { id } = validate(
      idParamsSchema,
      await context.params,
    );

    const { vote } = await validateBody(
      request,
      voteQuestionSchema,
    );

    const result = await setQuestionVote(
      id,
      user.id,
      vote,
    );

    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

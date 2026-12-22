import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  listAnswers,
  createAnswer,
} from "@/app/server/services/answer.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
  validateQuery,
} from "@/app/server/utils/validation";

import {
  idParamsSchema,
} from "@/validation/common.validation";

import {
  answerFiltersSchema,
  communityCreateAnswerSchema,
} from "@/validation/answer.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    const filters = validateQuery(request, answerFiltersSchema);
    const answers = await listAnswers(id, user.id, filters);
    return apiResponse(answers);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    const input = await validateBody(request, communityCreateAnswerSchema);
    const answer = await createAnswer(id, user.id, input);
    return apiResponse(answer, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

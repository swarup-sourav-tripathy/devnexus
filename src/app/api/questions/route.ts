import { requireUser } from "@/app/server/auth/require-user";

import {
  listQuestions,
  createQuestion,
} from "@/app/server/services/question.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
  validateBody,
} from "@/app/server/utils/validation";

import {
  questionFiltersSchema,
  communityCreateQuestionSchema,
} from "@/validation/question.validation";

export async function GET(request: Request) {
  try {
    const user = await requireUser();

    const filters = validateQuery(
      request,
      questionFiltersSchema,
    );

    const questions = await listQuestions(
      user.id,
      filters,
    );

    return apiResponse(questions);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    const input = await validateBody(
      request,
      communityCreateQuestionSchema,
    );

    const question = await createQuestion(
      user.id,
      input,
    );

    return apiResponse(question, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

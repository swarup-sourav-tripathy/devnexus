import { requireUser } from "@/app/server/auth/require-user";
import { incrementQuestionViews } from "@/app/server/services/question.service";
import { apiResponse, handleApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";
import { idParamsSchema } from "@/validation/common.validation";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    const result = await incrementQuestionViews(id)
    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

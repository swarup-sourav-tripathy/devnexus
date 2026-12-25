import { requireUser } from "@/app/server/auth/require-user";
import { incrementQuestionViews } from "@/app/server/services/question.service";
import { apiResponse, handleApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";
import { idParamsSchema } from "@/validation/common.validation";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "view",
    );

    if (blocked) return blocked;

    const { id } = validate(idParamsSchema, await context.params);
    const result = await incrementQuestionViews(id)
    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

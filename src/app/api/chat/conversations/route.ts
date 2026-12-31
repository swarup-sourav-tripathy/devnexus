import { requireUser } from "@/app/server/auth/require-user";

import {
  ApiError,
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

import {
  createDirectConversation,
} from "@/app/server/services/chat.service";

import {
  createConversationSchema,
} from "@/validation/chat.validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    const limited = await limitUserRequest(
      user.id,
      "chatConversationCreate",
    );

    if (limited) return limited;

    const contentType = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (contentType !== "application/json") {
      throw new ApiError(
        415,
        "Expected application/json",
        "UNSUPPORTED_MEDIA_TYPE",
      );
    }

    const body = await request.json().catch(() => null);

    const parsed = createConversationSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid conversation request",
        "VALIDATION_ERROR",
        parsed.error.flatten(),
      );
    }

    const result = await createDirectConversation(
      user.id,
      parsed.data.recipientId,
    );

    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

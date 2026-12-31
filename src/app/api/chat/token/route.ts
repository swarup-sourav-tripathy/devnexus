import { requireUser } from "@/app/server/auth/require-user";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

import {
  createChatToken,
} from "@/app/server/services/chat.service";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireUser();

    const limited = await limitUserRequest(
      user.id,
      "chatToken",
    );

    if (limited) return limited;

    const result = await createChatToken(user.id);

    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

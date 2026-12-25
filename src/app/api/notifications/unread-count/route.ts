import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  getUnreadNotificationCount,
} from "@/app/server/services/notification.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const blocked = await limitUserRequest(
      user.id,
      "notificationRead",
    );
    if (blocked) return blocked;
    const result = await getUnreadNotificationCount(user.id);
    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

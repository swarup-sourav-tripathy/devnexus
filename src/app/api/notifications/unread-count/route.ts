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

export async function GET() {
  try {
    const user = await requireUser();
    const result = await getUnreadNotificationCount(user.id);
    return apiResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}

import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  markAllNotificationsRead,
} from "@/app/server/services/notification.service";

import {
  handleApiError,
} from "@/app/server/utils/api-error";
import { limitUserRequest } from "@/app/server/utils/rate-limit";

export async function POST() {
  try {
    const user = await requireUser();
    const blocked = await limitUserRequest(
      user.id,
      "notificationManage",
    );
    if (blocked) return blocked;
    await markAllNotificationsRead(user.id);
    return new Response(null, {
      status: 204,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

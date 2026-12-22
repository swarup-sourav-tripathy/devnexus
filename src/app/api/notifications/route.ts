import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  listNotifications,
} from "@/app/server/services/notification.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validateQuery,
} from "@/app/server/utils/validation";

import {
  notificationFiltersSchema,
} from "@/validation/notification.validation";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const filters = validateQuery(request, notificationFiltersSchema);
    const notifications = await listNotifications(user.id, filters);
    return apiResponse(notifications);
  } catch (error) {
    return handleApiError(error);
  }
}

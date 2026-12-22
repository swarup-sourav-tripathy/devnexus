import {
  requireUser,
} from "@/app/server/auth/require-user";

import {
  markNotificationRead,
} from "@/app/server/services/notification.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  validate,
  validateBody,
} from "@/app/server/utils/validation";

import {
  idParamsSchema,
} from "@/validation/common.validation";

import {
  markNotificationReadSchema,
} from "@/validation/notification.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();
    const { id } = validate(idParamsSchema, await context.params);
    await validateBody(request, markNotificationReadSchema);
    const notification = await markNotificationRead(id, user.id);
    return apiResponse(notification);
  } catch (error) {
    return handleApiError(error);
  }
}

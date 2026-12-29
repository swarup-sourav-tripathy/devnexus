import { requireUser } from "@/app/server/auth/require-user";

import {
  getMyContentAnalytics,
} from "@/app/server/services/analytics.service";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import {
  limitUserRequest,
} from "@/app/server/utils/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();

    const blocked = await limitUserRequest(
      user.id,
      "read",
    );

    if (blocked) return blocked;

    const analytics = await getMyContentAnalytics(
      user.id,
    );

    const response = await apiResponse(analytics);

    response.headers.set(
      "Cache-Control",
      "private, no-store",
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

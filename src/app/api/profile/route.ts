import { requireUser } from "@/app/server/auth/require-user";
import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import { findProfileById, updateProfileById } from "@/app/server/services/profile.sevice";

import { validateBody } from "@/app/server/utils/validation";

import { extendedProfileSchema } from "@/validation/user.validation";

export async function GET() {
  try {
    const user = await requireUser();

    const profile = await findProfileById(user.id);

    return apiResponse(profile);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();

    const input = await validateBody(
      request,
      extendedProfileSchema,
    );

    const profile = await updateProfileById(
      user.id,
      input,
    );

    return apiResponse(profile);
  } catch (error) {
    return handleApiError(error);
  }
}
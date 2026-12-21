import { requireUser } from "@/app/server/auth/require-user";

import { findProfileById } from "@/app/server/services/profile.sevice";

import {
  apiResponse,
  handleApiError,
} from "@/app/server/utils/api-error";

import { validate } from "@/app/server/utils/validation";

import { profileParamsSchema } from "@/validation/user.validation";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser();

    const { id } = validate(
      profileParamsSchema,
      await context.params,
    );

    const profile = await findProfileById(id, user.id);

    return apiResponse(profile);
  } catch (error) {
    return handleApiError(error);
  }
}
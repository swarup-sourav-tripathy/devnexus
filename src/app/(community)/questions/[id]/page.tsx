import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import { idSchema } from "@/validation/common.validation";

import ContentDetail from "@/components/Content/ContentDetail";

export const metadata: Metadata = {
  title: "Doubt | DevNexus",
};

interface QuestionPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function QuestionPage({
  params,
}: QuestionPageProps) {
  const { id } = await params;

  const result = idSchema.safeParse(id);

  if (!result.success) {
    notFound();
  }

  await getCommunityViewer();

  return (
    <ContentDetail
      id={result.data}
      targetType="question"
    />
  );
}

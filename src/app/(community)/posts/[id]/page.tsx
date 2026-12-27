import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import { idSchema } from "@/validation/common.validation";

import ContentDetail from "@/components/Content/ContentDetail";

export const metadata: Metadata = {
  title: "Post | DevNexus",
};

interface PostPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PostPage({
  params,
}: PostPageProps) {
  const { id } = await params;

  const result = idSchema.safeParse(id);

  if (!result.success) {
    notFound();
  }

  await getCommunityViewer();

  return (
    <ContentDetail
      id={result.data}
      targetType="post"
    />
  );
}

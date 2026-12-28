import type { Metadata } from "next";

import EditContent from "@/components/Composer/EditContent";

export const metadata: Metadata = {
  title: "Edit Post | DevNexus",
};

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <EditContent
      id={id}
      targetType="post"
    />
  );
}

import type { Metadata } from "next";

import EditContent from "@/components/Composer/EditContent";

export const metadata: Metadata = {
  title: "Edit Doubt | DevNexus",
};

export default async function EditQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <EditContent
      id={id}
      targetType="question"
    />
  );
}

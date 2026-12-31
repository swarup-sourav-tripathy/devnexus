import ChatInbox from "@/components/Chat/ChatInbox";

export const metadata = {
  title: "Messages | DevNexus",
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    channel?: string;
  }>;
}) {
  const params = await searchParams;

  const channelId =
    typeof params.channel === "string" &&
    params.channel.length <= 64
      ? params.channel
      : undefined;

  return <ChatInbox channelId={channelId} />;
}

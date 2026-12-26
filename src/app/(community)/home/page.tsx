import { getCommunityViewer } from
  "@/app/server/auth/community-viewer";

import HomePage from "@/components/Home/Home";

export default async function Home() {
  await getCommunityViewer();

  return <HomePage />;
}

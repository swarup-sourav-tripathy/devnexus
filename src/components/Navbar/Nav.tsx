import { getCommunityViewer } from
  "@/app/server/auth/community-viewer";

import Navbar from "./Navbar";

export default async function Nav() {
  const viewer = await getCommunityViewer();

  return <Navbar viewer={viewer} />;
}

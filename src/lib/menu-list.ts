import {
  Home,
  Compass,
  Users,
  SquarePen,
  Bookmark,
  FileText,
  UserRound,
  Settings,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";

type Menu = {
  href: string;
  label: string;
  active: boolean;
  icon: LucideIcon;
};

type Group = {
  groupLabel: string;
  menus: Menu[];
};

export function getCommunityMenuList(
  pathname: string,
  userId?: string,
): Group[] {
  const ownProfilePath = userId
    ? `/users/${userId}`
    : null;

  const isOwnProfileRoute =
    Boolean(
      ownProfilePath &&
        (
          pathname === ownProfilePath ||
          pathname.startsWith(
            `${ownProfilePath}/`,
          ) ||
          pathname === "/profile/edit"
        ),
    );

  const groups: Group[] = [
    {
      groupLabel: "Community",

      menus: [
        {
          href: "/home",
          label: "Home",
          active: pathname === "/home",
          icon: Home,
        },

        {
          href: "/discover",
          label: "Discover",
          active: pathname === "/discover",
          icon: Compass,
        },

        {
          href: "/users",
          label: "Developers",

          active:
            pathname === "/users" ||
            (
              pathname.startsWith("/users/") &&
              !isOwnProfileRoute
            ),

          icon: Users,
        },

        {
          href: "/create",
          label: "Create",
          active: pathname === "/create",
          icon: SquarePen,
        },
      ],
    },
  ];

  if (userId) {
    groups.push({
      groupLabel: "Personal",

      menus: [
        {
          href: "/bookmarks",
          label: "Bookmarks",
          active: pathname === "/bookmarks",
          icon: Bookmark,
        },

        {
          href: "/my-content",
          label: "My content",
          active: pathname === "/my-content",
          icon: FileText,
        },

        {
          href: "/messages",
          label: "Messages",
          active:
            pathname === "/messages" ||
            pathname.startsWith("/messages/"),
          icon: MessageCircle,
        },

        {
          href: `/users/${userId}`,
          label: "My profile",
          active: isOwnProfileRoute,
          icon: UserRound,
        },

        {
          href: "/settings",
          label: "Settings",
          active: pathname === "/settings",
          icon: Settings,
        },
      ],
    });
  }

  return groups;
}

import {
  Home,
  Compass,
  Users,
  SquarePen,
  Bookmark,
  FileText,
  UserRound,
  Settings,
  Tag,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";

type Submenu = {
  href: string;
  label: string;
  active?: boolean;
};

type Menu = {
  href: string;
  label: string;
  active: boolean;
  icon: LucideIcon;
  submenus?: Submenu[];
};

type Group = {
  groupLabel: string;
  menus: Menu[];
};

function replaceIdInRoute(route: string, id: string) {
  return route.replace(":id", id);
}

export function getMenuList(pathname: string): Group[] {
  const pathSegments = pathname.split("/").filter(Boolean);
  const id = pathSegments[1] || "default-id";

  return [
    {
      groupLabel: "",
      menus: [
        {
          href: replaceIdInRoute(
            "/user-panel/:id/dashboard",
            id,
          ),
          label: "Dashboard",
          active: pathname.includes("/dashboard"),
          icon: LayoutGrid,
          submenus: [],
        },
      ],
    },
    {
      groupLabel: "Contents",
      menus: [
        {
          href: "",
          label: "Posts",
          active: pathname.includes("/posts"),
          icon: SquarePen,
          submenus: [
            {
              href: replaceIdInRoute(
                "/user-panel/:id/posts",
                id,
              ),
              label: "All Posts",
            },
            {
              href: replaceIdInRoute(
                "/user-panel/:id/newPosts",
                id,
              ),
              label: "New Post",
            },
          ],
        },
        {
          href: replaceIdInRoute(
            "/user-panel/:id/categories",
            id,
          ),
          label: "Categories",
          active: pathname.includes("/categories"),
          icon: Bookmark,
        },
        {
          href: replaceIdInRoute(
            "/user-panel/:id/tags",
            id,
          ),
          label: "Tags",
          active: pathname.includes("/tags"),
          icon: Tag,
        },
        {
          href: "/users",
          label: "Users",
          active: pathname.includes("/users"),
          icon: Users,
        },
      ],
    },
    {
      groupLabel: "Settings",
      menus: [
        {
          href: replaceIdInRoute(
            "/user-panel/:id/account",
            id,
          ),
          label: "Account",
          active: pathname.includes("/account"),
          icon: Settings,
        },
      ],
    },
  ];
}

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

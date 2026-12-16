
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { ContentType } from "@/types/content";

type ModalType =
  | "ask-question"
  | "edit-profile"
  | "delete-confirmation"
  | "upgrade-plan"
  | "feedback"
  | null;

interface UIState {
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  commandPaletteOpen: boolean;
  notificationPanelOpen: boolean;
  activeModal: ModalType;
  feedContentType: ContentType | "all";

  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;

  setCommandPaletteOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;

  setNotificationPanelOpen: (open: boolean) => void;
  toggleNotificationPanel: () => void;

  openModal: (modal: Exclude<ModalType, null>) => void;
  closeModal: () => void;
  setFeedContentType: (
    contentType: ContentType | "all"
  ) => void;

  resetUI: () => void;
}

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set) => ({
        sidebarOpen: true,
        mobileSidebarOpen: false,
        commandPaletteOpen: false,
        notificationPanelOpen: false,
        activeModal: null,
        feedContentType: "all",

        setSidebarOpen: (open) =>
          set({ sidebarOpen: open }),

        toggleSidebar: () =>
          set((state) => ({
            sidebarOpen: !state.sidebarOpen,
          })),

        setMobileSidebarOpen: (open) =>
          set({ mobileSidebarOpen: open }),

        toggleMobileSidebar: () =>
          set((state) => ({
            mobileSidebarOpen: !state.mobileSidebarOpen,
          })),

        setCommandPaletteOpen: (open) =>
          set({ commandPaletteOpen: open }),

        toggleCommandPalette: () =>
          set((state) => ({
            commandPaletteOpen: !state.commandPaletteOpen,
          })),

        setNotificationPanelOpen: (open) =>
          set({ notificationPanelOpen: open }),

        toggleNotificationPanel: () =>
          set((state) => ({
            notificationPanelOpen:
              !state.notificationPanelOpen,
          })),

        openModal: (modal) =>
          set({ activeModal: modal }),

        closeModal: () =>
          set({ activeModal: null }),

        setFeedContentType: (feedContentType) =>
          set({ feedContentType }),

        resetUI: () =>
          set({
            sidebarOpen: true,
            mobileSidebarOpen: false,
            commandPaletteOpen: false,
            notificationPanelOpen: false,
            activeModal: null,
            feedContentType: "all",
          }),
      }),
      {
        name: "devnexus-ui",

        partialize: (state) => ({
          sidebarOpen: state.sidebarOpen,
        }),
      }
    ),
    {
      name: "UIStore",
      enabled: process.env.NODE_ENV === "development",
    }
  )
);


import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

type ViewMode = "grid" | "list";

type SortBy = "name" | "size" | "createdAt" | "updatedAt";

type SortOrder = "asc" | "desc";

type UploadStatus =
  | "pending"
  | "uploading"
  | "completed"
  | "failed"
  | "cancelled";

type DriveModal =
  | "upload"
  | "create-folder"
  | "rename"
  | "move"
  | "delete"
  | null;

interface DriveItem {
  id: string;
  type: "file" | "folder";
}

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: UploadStatus;
  error?: string;
}

interface DriveState {
  viewMode: ViewMode;
  sortBy: SortBy;
  sortOrder: SortOrder;

  selectedItems: DriveItem[];
  previewFileId: string | null;

  uploadQueue: UploadItem[];
  activeModal: DriveModal;

  setViewMode: (mode: ViewMode) => void;
  setSortBy: (sortBy: SortBy) => void;
  setSortOrder: (order: SortOrder) => void;

  selectItem: (item: DriveItem) => void;
  deselectItem: (item: DriveItem) => void;
  toggleSelection: (item: DriveItem) => void;
  selectAll: (items: DriveItem[]) => void;
  clearSelection: () => void;

  openPreview: (fileId: string) => void;
  closePreview: () => void;

  addUploads: (files: File[]) => void;

  updateUploadProgress: (
    id: string,
    progress: number
  ) => void;

  updateUploadStatus: (
    id: string,
    status: UploadStatus,
    error?: string
  ) => void;

  removeUpload: (id: string) => void;
  clearCompletedUploads: () => void;

  openModal: (modal: Exclude<DriveModal, null>) => void;
  closeModal: () => void;

  resetDrive: () => void;
}

const isSameItem = (a: DriveItem, b: DriveItem) =>
  a.id === b.id && a.type === b.type;

export const useDriveStore = create<DriveState>()(
  devtools(
    persist(
      (set) => ({
        viewMode: "grid",
        sortBy: "updatedAt",
        sortOrder: "desc",

        selectedItems: [],
        previewFileId: null,

        uploadQueue: [],
        activeModal: null,

        setViewMode: (mode) =>
          set({ viewMode: mode }),

        setSortBy: (sortBy) =>
          set({ sortBy }),

        setSortOrder: (order) =>
          set({ sortOrder: order }),

        selectItem: (item) =>
          set((state) => ({
            selectedItems: state.selectedItems.some(
              (selected) => isSameItem(selected, item)
            )
              ? state.selectedItems
              : [...state.selectedItems, item],
          })),

        deselectItem: (item) =>
          set((state) => ({
            selectedItems: state.selectedItems.filter(
              (selected) => !isSameItem(selected, item)
            ),
          })),

        toggleSelection: (item) =>
          set((state) => ({
            selectedItems: state.selectedItems.some(
              (selected) => isSameItem(selected, item)
            )
              ? state.selectedItems.filter(
                  (selected) => !isSameItem(selected, item)
                )
              : [...state.selectedItems, item],
          })),

        selectAll: (items) =>
          set({
            selectedItems: [
              ...new Map(
                items.map((item) => [
                  `${item.type}:${item.id}`,
                  item,
                ])
              ).values(),
            ],
          }),

        clearSelection: () =>
          set({ selectedItems: [] }),

        openPreview: (fileId) =>
          set({ previewFileId: fileId }),

        closePreview: () =>
          set({ previewFileId: null }),

        addUploads: (files) =>
          set((state) => ({
            uploadQueue: [
              ...state.uploadQueue,
              ...files.map(
                (file): UploadItem => ({
                  id: crypto.randomUUID(),
                  file,
                  progress: 0,
                  status: "pending",
                })
              ),
            ],
          })),

        updateUploadProgress: (id, progress) =>
          set((state) => ({
            uploadQueue: state.uploadQueue.map((item) =>
              item.id === id
                ? {
                    ...item,
                    progress: Math.min(
                      100,
                      Math.max(0, progress)
                    ),
                  }
                : item
            ),
          })),

        updateUploadStatus: (id, status, error) =>
          set((state) => ({
            uploadQueue: state.uploadQueue.map((item) =>
              item.id === id
                ? {
                    ...item,
                    status,
                    error,
                    progress:
                      status === "completed"
                        ? 100
                        : item.progress,
                  }
                : item
            ),
          })),

        removeUpload: (id) =>
          set((state) => ({
            uploadQueue: state.uploadQueue.filter(
              (item) => item.id !== id
            ),
          })),

        clearCompletedUploads: () =>
          set((state) => ({
            uploadQueue: state.uploadQueue.filter(
              (item) => item.status !== "completed"
            ),
          })),

        openModal: (modal) =>
          set({ activeModal: modal }),

        closeModal: () =>
          set({ activeModal: null }),

        resetDrive: () =>
          set({
            selectedItems: [],
            previewFileId: null,
            uploadQueue: [],
            activeModal: null,
          }),
      }),
      {
        name: "devnexus-drive",

        partialize: (state) => ({
          viewMode: state.viewMode,
          sortBy: state.sortBy,
          sortOrder: state.sortOrder,
        }),
      }
    ),
    {
      name: "DriveStore",
      enabled: process.env.NODE_ENV === "development",
    }
  )
);

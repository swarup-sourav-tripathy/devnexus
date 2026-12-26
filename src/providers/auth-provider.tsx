"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import type { User } from "@supabase/supabase-js";

import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";
import { logout } from "@/app/server/auth/actions";

import { cancelAllRequests } from
  "@/services/request-registry";

import { useDraftStore } from "@/store/draft.store";
import { useUIStore } from "@/store/ui.store";
import { useDriveStore } from "@/store/drive.store";
import { useAIWorkspaceStore } from "@/store/ai-workspace.store";
import { useSandboxStore } from "@/store/sandbox.store";
import { useSupportChatStore } from "@/store/support-chat.store";

interface AuthContextValue {
  user: User | null;
  isReady: boolean;
  signOut: () => Promise<void>;
}

const AuthContext =
  createContext<AuthContextValue | null>(null);

function clearAccountState(
  queryClient: QueryClient,
  userId: string | null,
) {
  cancelAllRequests();

  queryClient.clear();

  if (userId) {
    const drafts = useDraftStore.getState();

    drafts.clearUserDrafts(userId);
    drafts.clearDraftContentType(userId);
    drafts.clearAnswerDraftImages(userId);
  }

  useUIStore.getState().resetUI();
  useDriveStore.getState().resetDrive();
  useAIWorkspaceStore.getState().reset();
  useSandboxStore.getState().reset();
  useSupportChatStore.getState().reset();
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [supabase] = useState(() => createClient());

  const [user, setUser] = useState<User | null>(null);

  const [isReady, setIsReady] = useState(false);

  const previousId = useRef<
    string | null | undefined
  >(undefined);

  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUser = session?.user ?? null;
        const nextId = nextUser?.id ?? null;
        const oldId = previousId.current;

        if (
          oldId !== undefined &&
          oldId !== nextId
        ) {
          clearAccountState(queryClient, oldId);

          router.refresh();
        }

        previousId.current = nextId;

        setUser(nextUser);
        setIsReady(true);
      },
    );

    return () => subscription.unsubscribe();
  }, [supabase, queryClient, router]);

  async function signOut() {
    const oldId =
      previousId.current ?? user?.id ?? null;

    const response = await logout();

    if (!response.success) {
      throw new Error(response.message);
    }

    // Do not rely exclusively on browser auth events
    // when cookies are removed by a Server Action.
    clearAccountState(queryClient, oldId);

    previousId.current = null;

    setUser(null);
    setIsReady(true);

    window.location.replace("/signin");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isReady,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth requires AuthProvider",
    );
  }

  return context;
}

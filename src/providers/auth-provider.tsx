"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { cancelAllRequests } from "@/services/request-registry";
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
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const previousId = useRef<string | null | undefined>(undefined);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      const nextId = nextUser?.id ?? null;
      const oldId = previousId.current;
      if (oldId !== undefined && oldId !== nextId) {
        cancelAllRequests();
        queryClient.clear();
        if (oldId) {
          useDraftStore
            .getState()
            .clearUserDrafts(oldId);

          useDraftStore
            .getState()
            .clearDraftContentType(oldId);

          useDraftStore
            .getState()
            .clearAnswerDraftImages(oldId);
        }
        useUIStore.getState().resetUI();
        useDriveStore.getState().resetDrive();
        useAIWorkspaceStore.getState().reset();
        useSandboxStore.getState().reset();
        useSupportChatStore.getState().reset();
      }
      if (oldId !== undefined && oldId !== nextId) {
        // Refresh Server Components after a browser-side identity change.
        // Do not call another Supabase method inside the auth callback.
        router.refresh();
      }
      previousId.current = nextId;
      setUser(nextUser);
      setIsReady(true);
    });
    return () => subscription.unsubscribe();
  }, [supabase, queryClient, router]);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    // SIGNED_OUT listener clears account-specific state.
  };

  return <AuthContext.Provider value={{ user, isReady, signOut }}>{children}</AuthContext.Provider>;
}

// For presentation/cache scope only. Every protected server route must verify
// the user independently using the server Supabase client.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth requires AuthProvider");
  return context;
}

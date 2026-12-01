import type { ReactNode } from "react";
import { useDisplayMode, useHostContext, useViewport } from "skybridge/web";
import { Skeleton } from "@/components/ui/skeleton.js";
import "@/index.css";

export function NotesFrame({ children, workspace = false }: { children: ReactNode; workspace?: boolean }) {
  const theme = useHostContext("theme");
  const [displayMode] = useDisplayMode();
  const { maxHeight } = useViewport();
  const fullscreen = workspace && displayMode === "fullscreen";

  return (
    <div className={`notes-theme ${theme === "dark" ? "dark" : ""}`}>
      <div
        className={
          workspace
            ? "flex min-h-0 flex-col overflow-hidden bg-background font-sans text-foreground antialiased"
            : "rounded-xl border border-border bg-background p-5 font-sans text-foreground antialiased sm:p-7"
        }
        style={workspace ? { height: fullscreen ? "100dvh" : maxHeight ? Math.min(maxHeight, 560) : 560 } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

export function NotesLoading({ label, workspace = false }: { label: string; workspace?: boolean }) {
  return (
    <NotesFrame workspace={workspace}>
      <div role="status" aria-label={label} className={`space-y-5 ${workspace ? "p-6" : ""}`}>
        <span className="sr-only">{label}</span>
        <Skeleton className="h-7 w-36 motion-reduce:animate-none" />
        <Skeleton className="h-16 w-full motion-reduce:animate-none" />
        <Skeleton className="h-16 w-4/5 motion-reduce:animate-none" />
      </div>
    </NotesFrame>
  );
}

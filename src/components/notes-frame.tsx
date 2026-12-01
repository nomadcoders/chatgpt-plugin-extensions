import type { ReactNode } from "react";
import { useHostContext } from "skybridge/web";
import { Skeleton } from "@/components/ui/skeleton.js";
import "@/index.css";

export function NotesFrame({ children }: { children: ReactNode }) {
  const theme = useHostContext("theme");

  return (
    <div className={`notes-theme ${theme === "dark" ? "dark" : ""}`}>
      <div className="rounded-xl border border-border bg-background p-5 font-sans text-foreground antialiased sm:p-7">
        {children}
      </div>
    </div>
  );
}

export function NotesLoading({ label }: { label: string }) {
  return (
    <NotesFrame>
      <div role="status" aria-label={label} className="space-y-5">
        <span className="sr-only">{label}</span>
        <Skeleton className="h-7 w-36 motion-reduce:animate-none" />
        <Skeleton className="h-16 w-full motion-reduce:animate-none" />
        <Skeleton className="h-16 w-4/5 motion-reduce:animate-none" />
      </div>
    </NotesFrame>
  );
}

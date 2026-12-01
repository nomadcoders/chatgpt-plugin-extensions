import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useViewport } from "skybridge/web";
import { useCallTool, useToolInfo } from "@/helpers.js";
import { NotesFrame, NotesLoading } from "@/components/notes-frame.js";

export default function NotesLayout() {
  const { output, isPending } = useToolInfo<"browse_notes">();
  // browse_notes never changes, so UI writes reload the list with list_notes.
  const { callToolAsync: listNotes, data: refreshedList } = useCallTool("list_notes");

  async function refreshNotes() {
    await listNotes({});
  }

  const { safeArea } = useViewport();
  const { pathname } = useLocation();
  const isNoteOpen = pathname !== "/";

  if (isPending) return <NotesLoading label="Loading notes…" workspace />;

  const notes = refreshedList?.structuredContent.notes ?? output.notes;

  return (
    <NotesFrame workspace>
      <header
        style={{ paddingTop: Math.max(16, safeArea.insets.top) }}
        className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7"
      >
        <h1 className="text-lg font-semibold tracking-tight">NotesGPT</h1>
        <span className="text-xs text-muted-foreground">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </span>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Notes"
          style={{
            paddingBottom: Math.max(12, safeArea.insets.bottom),
            paddingLeft: Math.max(12, safeArea.insets.left),
          }}
          className={`min-h-0 w-full shrink-0 overflow-y-auto bg-muted/35 p-3 md:block md:w-72 md:border-r md:border-border lg:w-80 ${isNoteOpen ? "hidden" : "block"}`}
        >
          <div className="flex items-center justify-between gap-3 px-3 pt-3 pb-4">
            <h2 className="text-sm font-semibold">All notes</h2>
            <Link
              to="/new"
              className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              New note
            </Link>
          </div>
          <ul className="space-y-1">
            {notes.map((note) => (
              <li key={note.id}>
                <NavLink
                  to={`/notes/${encodeURIComponent(note.id)}`}
                  className={({ isActive }) =>
                    `block w-full rounded-lg px-3 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${isActive ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`
                  }
                >
                  <span className="block text-sm font-semibold wrap-anywhere">{note.title}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <section
          aria-label="Note content"
          style={{ paddingBottom: safeArea.insets.bottom, paddingRight: safeArea.insets.right }}
          className={`min-h-0 min-w-0 flex-1 overflow-y-auto md:block ${isNoteOpen ? "block" : "hidden"}`}
        >
          <Outlet context={{ refreshNotes }} />
        </section>
      </div>
    </NotesFrame>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { useCallTool } from "@/helpers.js";
import NoteForm from "@/components/note-form.js";

export default function NoteDetails({ edit = false }: { edit?: boolean }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshNotes } = useOutletContext<{ refreshNotes: () => Promise<void> }>();
  const { callTool, data, isPending } = useCallTool("read_note");
  const { callToolAsync: deleteNote, isPending: isDeleting } = useCallTool("delete_note");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Refetch after leaving the edit screen so the reader shows the saved note.
  useEffect(() => {
    setConfirmDelete(false);
    if (id) callTool({ id });
  }, [id, edit, callTool]);

  async function removeNote() {
    await deleteNote({ id: id! });
    await refreshNotes();
    navigate("/");
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-6 sm:px-10 sm:py-10 lg:px-14">
      <Link
        to="/"
        className="mb-7 inline-block rounded-md border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current md:hidden"
      >
        All notes
      </Link>
      {isPending || !data ? (
        <p role="status" className="py-8 text-sm text-muted-foreground">Loading note…</p>
      ) : edit ? (
        <NoteForm note={data.structuredContent.note} />
      ) : (
        <article>
          <div className="mb-7 flex items-center gap-3">
            <Link
              to={`/notes/${encodeURIComponent(data.structuredContent.note.id)}/edit`}
              className="rounded-md border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              Edit note
            </Link>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-md px-3 py-2 text-sm text-red-700 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-red-300"
            >
              Delete note
            </button>
          </div>
          {confirmDelete && (
            <div className="mb-7 space-y-3 rounded-lg border border-border bg-muted p-4">
              <p className="text-sm">Delete “{data.structuredContent.note.title}”? This cannot be undone.</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={removeNote}
                  className="rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  {isDeleting ? "Deleting…" : "Confirm delete"}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-md border border-border px-3 py-2 text-sm hover:bg-card disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          <h2 className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-4xl">
            {data.structuredContent.note.title}
          </h2>
          <p className="mt-9 max-w-[70ch] whitespace-pre-wrap text-base leading-8 wrap-anywhere">
            {data.structuredContent.note.content || "This note is empty."}
          </p>
        </article>
      )}
    </div>
  );
}

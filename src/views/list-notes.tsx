import { useToolInfo } from "@/helpers.js";
import { NotesFrame, NotesLoading } from "@/components/notes-frame.js";
import { Card, CardContent } from "@/components/ui/card.js";

export default function ListNotes() {
  const { output, isPending } = useToolInfo<"list_notes">();

  if (isPending) return <NotesLoading label="Loading notes…" />;
  if (!output) return <NotesFrame><p role="alert">Could not load notes.</p></NotesFrame>;

  return (
    <NotesFrame>
      <header className="mb-6 flex items-baseline justify-between gap-4 border-b border-border pb-4">
        <h2 className="font-semibold text-3xl tracking-tight">Your notes</h2>
        <span className="shrink-0 text-xs text-muted-foreground">
          {output.notes.length} {output.notes.length === 1 ? "note" : "notes"}
        </span>
      </header>
      {output.notes.length === 0 ? (
        <p className="py-8 text-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <ul className="space-y-3">
          {output.notes.map((note) => (
            <li key={note.id}>
              <Card className="rounded-lg shadow-none">
                <CardContent className="space-y-2 p-4 sm:px-5">
                  <h3 className="text-base font-medium wrap-anywhere">{note.title}</h3>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </NotesFrame>
  );
}

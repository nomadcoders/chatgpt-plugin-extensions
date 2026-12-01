import { useToolInfo } from "@/helpers.js";
import { NotesFrame, NotesLoading } from "@/components/notes-frame.js";
import { Card, CardContent, CardHeader } from "@/components/ui/card.js";

export default function ReadNote() {
  const { output, isPending } = useToolInfo<"read_note">();

  if (isPending) return <NotesLoading label="Loading note…" />;
  if (!output) {
    return <NotesFrame><p role="alert">Could not load this note.</p></NotesFrame>;
  }

  const { note } = output;

  return (
    <NotesFrame>
      <Card className="rounded-lg shadow-none">
        <article>
          <CardHeader className="gap-3 p-5 sm:p-7">
            <h2 className="font-semibold text-3xl leading-tight tracking-tight wrap-anywhere">{note.title}</h2>
          </CardHeader>
          <CardContent className="px-5 pb-6 sm:px-7 sm:pb-8">
            <div className="border-t border-border pt-5">
              <p className={`whitespace-pre-wrap text-base leading-8 wrap-anywhere ${note.content ? "" : "italic text-muted-foreground"}`}>
                {note.content || "This note is empty."}
              </p>
            </div>
          </CardContent>
        </article>
      </Card>
    </NotesFrame>
  );
}

import type {} from "webmcp-types";
import { z } from "zod";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { useModelContext, useSendFollowUpMessage } from "skybridge/web";
import { useCallTool } from "@/helpers.js";
import { Input } from "@/components/ui/input.js";
import { Textarea } from "@/components/ui/textarea.js";

type Note = { id: string; title: string; content: string };

const draftChanges = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
});

export default function NoteForm({ note }: { note?: Note }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const { callToolAsync: createNote, isPending: isCreating } = useCallTool("create_note");
  const { callToolAsync: updateNote, isPending: isUpdating } = useCallTool("update_note");
  const { refreshNotes } = useOutletContext<{ refreshNotes: () => Promise<void> }>();
  const navigate = useNavigate();
  const isSaving = isCreating || isUpdating;
  const { supported, update } = useModelContext();
  const sendMessage = useSendFollowUpMessage();
  const [isAsking, setIsAsking] = useState(false);

  // Share the unsaved draft with ChatGPT every time it changes.
  useEffect(() => {
    if (!supported) return;
    update({
      structuredContent: {
        draft: { noteId: note?.id ?? null, title, content, status: "unsaved" },
      },
    });
  }, [title, content, note?.id, supported, update]);

  // Clear it once, when leaving the form.
  useEffect(() => {
    if (!supported) return;
    return () => {
      update({ structuredContent: {}, content: [] });
    };
  }, [supported, update]);

  // Let ChatGPT fill the form while it is open. Saving stays a separate click.
  useEffect(() => {
    if (!document.modelContext || isSaving) return;
    const controller = new AbortController();

    document.modelContext.registerTool(
      {
        name: "update_draft",
        description:
          "Fill the title and/or content of the unsaved NotesGPT draft. Omitted fields stay unchanged. This does not save the note.",
        inputSchema: z.toJSONSchema(draftChanges),
        execute: async (input) => {
          const changes = draftChanges.parse(input);
          if (changes.title !== undefined) setTitle(changes.title);
          if (changes.content !== undefined) setContent(changes.content);
          return { success: true };
        },
      },
      { signal: controller.signal },
    );

    // Remove the action when leaving the form or starting to save.
    return () => controller.abort();
  }, [isSaving]);

  async function askForTitle() {
    setIsAsking(true);
    try {
      // Make sure ChatGPT has the latest draft before it answers.
      await update({
        structuredContent: {
          draft: { noteId: note?.id ?? null, title, content, status: "unsaved" },
        },
      });
      await sendMessage("Give this draft a concise title.");
    } finally {
      setIsAsking(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = note
      ? await updateNote({ id: note.id, title, content })
      : await createNote({ title, content });
    await refreshNotes();
    navigate(`/notes/${encodeURIComponent(result.structuredContent.note.id)}`);
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <h2 className="text-3xl font-semibold tracking-tight">{note ? "Edit note" : "New note"}</h2>
      <fieldset disabled={isSaving} className="space-y-6 disabled:opacity-70">
        <div className="space-y-2">
          <label htmlFor="note-title" className="text-sm font-medium">Title</label>
          <Input
            id="note-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            autoFocus
            className="bg-card"
          />
          <button
            type="button"
            onClick={askForTitle}
            disabled={!content.trim() || !supported || isAsking}
            className="rounded-md border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAsking ? "Sending…" : "Ask ChatGPT for a title"}
          </button>
        </div>
        <div className="space-y-2">
          <label htmlFor="note-content" className="text-sm font-medium">Content</label>
          <Textarea
            id="note-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={12}
            className="min-h-64 resize-y bg-card text-base leading-7"
          />
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-wait disabled:opacity-60"
        >
          {isSaving ? "Saving…" : "Save note"}
        </button>
        <Link
          to={note ? `/notes/${encodeURIComponent(note.id)}` : "/"}
          className="rounded-md px-4 py-2.5 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

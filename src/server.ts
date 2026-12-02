import { Skybridge } from "skybridge/server";
import { z } from "zod";

type Note = {
  id: string;
  title: string;
  content: string;
};

// Shared by tool calls in this process. Restarts restore these sample notes.
const notes = new Map<string, Note>([
  [
    "course-ideas",
    {
      id: "course-ideas",
      title: "Course ideas",
      content: "Teach MCP tools first, then add Plugin Extensions.",
    },
  ],
  [
    "shopping-list",
    {
      id: "shopping-list",
      title: "Shopping list",
      content: "Coffee, milk, and bread.",
    },
  ],
  [
    "weekend-plans",
    {
      id: "weekend-plans",
      title: "Weekend plans",
      content: "Read a book and go for a walk.",
    },
  ],
]);

function createNote(title: string, content: string) {
  const slug =
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "note";

  let id = slug;
  let suffix = 2;
  while (notes.has(id)) {
    id = `${slug}-${suffix}`;
    suffix++;
  }

  const note: Note = { id, title, content };
  notes.set(note.id, note);
  return note;
}

export const app = new Skybridge({
  name: "my-notes-gpt",
  version: "0.0.1",
  handler: (server) => {
    server.registerMentions({
      name: "search_note_mentions",
      description: "Search saved notes to mention in the composer.",
      handler: async ({ query }) => {
        console.log(query);
        return {
          items: [...notes.values()]
            .filter((note) =>
              note.title.toLowerCase().includes(query.trim().toLowerCase()),
            )
            .map((note) => ({
              type: "resource_link",
              uri: `notes:///${encodeURIComponent(note.id)}`,
              name: note.title,
              mimeType: "application/json",
            })),
        };
      },
    });

    // Tell ChatGPT which tool searches mentions.
    server.server.registerCapabilities({
      extensions: { "openai/mentions": { searchTool: "search_note_mentions" } },
    });

    return server
      .registerTool(
        {
          name: "browse_notes",
          title: "My Notes GPT",
          icons: [
            {
              src: "https://gordon-historical-chairs-tba.trycloudflare.com/assets/icon.svg",
              mimeType: "image/svg+xml",
            },
          ],
          description: "Open the NotesGPT notebook to browse notes.",
          inputSchema: {},
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
          },
          openai: { entrypoints: [{ type: "global" }] },
          view: {
            component: "notes-app",
            description:
              "A notebook displaying note titles. Do not repeat the displayed notes in your response.",
          },
        },
        async () => {
          const summaries = [...notes.values()].map(({ id, title }) => ({
            id,
            title,
          }));
          return {
            content: [
              { type: "text", text: `Found ${summaries.length} notes.` },
            ],
            structuredContent: { notes: summaries },
          };
        },
      )
      .registerTool(
        {
          name: "create_note",
          description:
            "Create a note with a title and content. Returns the created note and its ID.",
          inputSchema: {
            title: z
              .string()
              .trim()
              .min(1)
              .describe("The note title. Must not be blank."),
            content: z
              .string()
              .describe("The full text of the note. Can be empty."),
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            openWorldHint: false,
          },
        },
        async ({ title, content }) => {
          const note = createNote(title, content);
          return {
            content: [{ type: "text", text: `Created note "${note.title}".` }],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "list_notes",
          description:
            "List all notes with their IDs and titles. Use read_note to get a note's content.",
          inputSchema: {},
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
          },
          view: {
            component: "list-notes",
            description:
              "Displays all note titles. Do not repeat the list in your response.",
          },
        },
        async () => {
          const summaries = [...notes.values()].map(({ id, title }) => ({
            id,
            title,
          }));
          return {
            content: [
              { type: "text", text: `Found ${summaries.length} notes.` },
            ],
            structuredContent: { notes: summaries },
          };
        },
      )
      .registerTool(
        {
          name: "read_note",
          description: "Read a note's full content using its ID.",
          inputSchema: {
            id: z
              .string()
              .min(1)
              .describe("The note ID returned by list_notes or create_note."),
          },
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
          },
        },
        async ({ id }) => {
          const note = notes.get(id)!;
          return {
            content: [{ type: "text", text: `Read note "${note.title}".` }],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "update_note",
          description:
            "Update a note by ID. Supplied fields replace existing values; omitted fields stay unchanged. Read the note first when appending or editing existing content.",
          inputSchema: {
            id: z
              .string()
              .min(1)
              .describe("The note ID returned by list_notes or create_note."),
            title: z
              .string()
              .trim()
              .min(1)
              .describe("The note title. Must not be blank.")
              .optional(),
            content: z
              .string()
              .describe("The full text of the note. Can be empty.")
              .optional(),
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            openWorldHint: false,
          },
        },
        async ({ id, title, content }) => {
          const existing = notes.get(id)!;
          const note: Note = {
            id,
            title: title ?? existing.title,
            content: content ?? existing.content,
          };
          notes.set(id, note);
          return {
            content: [{ type: "text", text: `Updated note "${note.title}".` }],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "delete_note",
          description: "Permanently delete a note by ID.",
          inputSchema: {
            id: z
              .string()
              .min(1)
              .describe("The note ID returned by list_notes or create_note."),
          },
          annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            openWorldHint: false,
          },
        },
        async ({ id }) => {
          const note = notes.get(id)!;
          notes.delete(id);
          return {
            content: [{ type: "text", text: `Deleted note "${note.title}".` }],
            structuredContent: { deletedId: id },
          };
        },
      );
  },
});

export type AppType = typeof app;

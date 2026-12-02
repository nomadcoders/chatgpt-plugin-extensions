import { requestFormInput, ResourceTemplate, Skybridge } from "skybridge/server";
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

// Deep link format from the OpenAI extensions spec (web).
const pluginPath =
  "plugins/plugin_asdk_app_6b0eadee5438819194df3a4faeea0788/app/browse_notes";

// Shared in this process and reset on restart, like the notes.
let preferences = { defaultTitle: "Untitled note", defaultContent: "" };

function noteLinks(id: string) {
  const path = encodeURIComponent(`/notes/${encodeURIComponent(id)}`);
  return `[Open on web](https://chatgpt.com/${pluginPath}?path=${path})`;
}

export const app = new Skybridge({
  name: "my-notes-gpt",
  version: "0.0.1",
  handler: (server) => {
    server.registerSettings({
      fields: {
        defaultTitle: {
          title: "Default note title",
          description: "Prefills the title in the native create-note form.",
          schema: z.string().trim().min(1).max(120),
        },
        defaultContent: {
          title: "Default note content",
          description: "Prefills the content in the native create-note form.",
          schema: z.string().max(2000),
        },
      },
      read: () => preferences,
      // Only the changed fields arrive, so merge them into the rest.
      update: (changes) => {
        preferences = { ...preferences, ...changes };
        return preferences;
      },
    });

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
              uri: `notes://${note.id}`,
              name: note.title,
            })),
        };
      },
    });

    // Serve mentioned notes so the host can read them.
    server.registerResource(
      "note",
      new ResourceTemplate("notes://{id}", { list: undefined }),
      { mimeType: "application/json" },
      async (uri, { id }) => ({
        contents: [
          { uri: uri.href, text: JSON.stringify(notes.get(String(id))) },
        ],
      }),
    );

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
          description:
            "Open the NotesGPT notebook to browse notes. The result includes an Open on web link for each note. When the user asks for links, give these exact links; never make up links.",
          inputSchema: {},
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
          },
          openai: { entrypoints: [{ type: "global" }, { type: "thread" }] },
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
              {
                type: "text",
                text: [
                  `Found ${summaries.length} notes.`,
                  ...summaries.map(
                    (note) => `- ${note.title}: ${noteLinks(note.id)}`,
                  ),
                ].join("\n"),
              },
            ],
            structuredContent: { notes: summaries },
          };
        },
      )
      .registerTool(
        {
          name: "create_note_with_form",
          description:
            "Create a note using a native ChatGPT form. Use when the user asks to fill out a form to create a note. Wait for submission before saving.",
          inputSchema: {},
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            openWorldHint: false,
          },
        },
        async (_args, extra) => {
          const form = requestFormInput(extra, {
            key: "new-note",
            message: "Create a note in NotesGPT",
            requestedSchema: {
              type: "object",
              properties: {
                title: {
                  type: "string",
                  title: "Title",
                  minLength: 1,
                  maxLength: 120,
                  default: preferences.defaultTitle,
                },
                content: {
                  type: "string",
                  title: "Content",
                  default: preferences.defaultContent,
                },
              },
              required: ["title", "content"],
            },
          });

          // First call: ask ChatGPT to show the form. It calls again with the answer.
          if ("resultType" in form && form.resultType === "input_required") return form;

          if (form.action !== "accept") {
            return { content: [{ type: "text", text: "Canceled. No note was created." }] };
          }

          const { title, content } = z
            .object({ title: z.string().trim().min(1), content: z.string() })
            .parse(form.content);
          const note = createNote(title, content);
          return {
            content: [{ type: "text", text: `Created note "${note.title}". ${noteLinks(note.id)}` }],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "create_note",
          description:
            "Create a note with a title and content. Returns the created note and its ID. The result includes an Open on web link for each note. When the user asks for links, give these exact links; never make up links.",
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
            content: [
              {
                type: "text",
                text: `Created note "${note.title}". ${noteLinks(note.id)}`,
              },
            ],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "list_notes",
          description:
            "List all notes with their IDs and titles. Use read_note to get a note's content. The result includes an Open on web link for each note. When the user asks for links, give these exact links; never make up links.",
          inputSchema: {},
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            openWorldHint: false,
          },
        },
        async () => {
          const summaries = [...notes.values()].map(({ id, title }) => ({
            id,
            title,
          }));
          return {
            content: [
              {
                type: "text",
                text: [
                  `Found ${summaries.length} notes.`,
                  ...summaries.map(
                    (note) => `- ${note.title}: ${noteLinks(note.id)}`,
                  ),
                ].join("\n"),
              },
            ],
            structuredContent: { notes: summaries },
          };
        },
      )
      .registerTool(
        {
          name: "read_note",
          description:
            "Read a note's full content using its ID. The result includes an Open on web link for each note. When the user asks for links, give these exact links; never make up links.",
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
            content: [
              {
                type: "text",
                text: `Read note "${note.title}". ${noteLinks(note.id)}`,
              },
            ],
            structuredContent: { note },
          };
        },
      )
      .registerTool(
        {
          name: "update_note",
          description:
            "Update a note by ID. The result includes an Open on web link for each note. When the user asks for links, give these exact links; never make up links. Supplied fields replace existing values; omitted fields stay unchanged. Read the note first when appending or editing existing content.",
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
            content: [
              {
                type: "text",
                text: `Updated note "${note.title}". ${noteLinks(note.id)}`,
              },
            ],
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

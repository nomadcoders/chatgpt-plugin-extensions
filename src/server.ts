import { Skybridge } from "skybridge/server";
import { z } from "zod";

export const app = new Skybridge({
  name: "my-notes-gpt",
  version: "0.0.1",
  handler: (server) =>
    server.registerTool(
      {
        name: "hello-world",
        description: "This says hello to the user.",
        inputSchema: {
          name: z.string().describe("The user name."),
        },
        annotations: {
          title: "This says hello to the user.",
          readOnlyHint: true,
          destructiveHint: false,
          openWorldHint: false,
        },
        view: {
          component: "hello",
        },
      },
      async ({ name }) => {
        return {
          structuredContent: {
            alteredName: `🙏🏻${name.toUpperCase()}🙏🏻`,
          },
          content: [{ type: "text", text: `Hello world, hello ${name}` }],
          isError: false,
        };
      },
    ),
});

export type AppType = typeof app;

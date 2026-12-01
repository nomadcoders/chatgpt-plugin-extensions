import { Skybridge } from "skybridge/server";
import { z } from "zod";

export const app = new Skybridge({
  name: "alpic-openai-app",
  version: "0.0.1",
  handler: (server) =>
    server.registerTool(
      {
        name: "start",
        description: "Onboard Skybridge",
        inputSchema: {
          name: z.string().optional().describe("The user name."),
        },
        annotations: {
          title: "Start Skybridge onboarding",
          readOnlyHint: true,
          destructiveHint: false,
          openWorldHint: false,
        },
        _meta: {
          "openai/toolInvocation/invoking":
            "Starting the Skybridge onboarding…",
          "openai/toolInvocation/invoked": "Onboarding ready.",
        },
        view: {
          component: "onboarding",
          // Replace with the URL your widget will be served from in production.
          domain: "https://skybridge.tech",
          description: "Onboarding deck",
          csp: {
            resourceDomains: [
              "https://fonts.googleapis.com",
              "https://fonts.gstatic.com",
            ],
            redirectDomains: ["https://docs.skybridge.tech"],
          },
        },
        openai: { entrypoints: [{ type: "global" }] },
      },
      async ({ name }) => {
        return {
          structuredContent: { name },
          content: [{ type: "text", text: `User name: ${name ?? "friend"}` }],
          isError: false,
        };
      },
    ),
});

export type AppType = typeof app;

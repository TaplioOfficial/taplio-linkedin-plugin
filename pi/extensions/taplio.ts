// Registers the Taplio MCP server (https://mcp.taplio.com/, OAuth) for the session.
// Sign in with /mcp login taplio. A "taplio" server in mcp.json takes precedence.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function taplio(pi: ExtensionAPI) {
  pi.registerMcpServer("taplio", {
    url: "https://mcp.taplio.com/",
    description: "Taplio for LinkedIn: the user's LinkedIn profile, posts, drafts, scheduling, analytics, inspiration, leads, comments, likes and connection requests, through their Taplio account.",
  });
}

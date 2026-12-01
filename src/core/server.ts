import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

/**
 * Read the server version from package.json so the version advertised in the
 * MCP handshake stays in sync with the package and never drifts. From the
 * compiled location (build/core/server.js) package.json sits two levels up.
 * @returns The package version, or "0.0.0" if it cannot be read
 */
function packageVersion(): string {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const pkg = JSON.parse(readFileSync(join(here, '..', '..', 'package.json'), 'utf8'));
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

/**
 * Guidance returned in the initialize handshake. Clients show it to the agent
 * in every session, so it routes NightVision work to these tools (and to the
 * NightVision skills where the agent has them) instead of the CLI or raw
 * REST calls. Keep it short: it is spent on every session's context.
 */
export const SERVER_INSTRUCTIONS = [
  'Use these tools for all NightVision work: projects, targets, app logins, crawler paths, traffic recordings, starting and watching scans, findings and reports.',
  'Use the nightvision CLI only for a step no tool here covers (creating a project, changing a target\'s URL, spec or scope exclusions, a --login-check), and say which step.',
  'Never call the NightVision REST API directly with curl or a script: the tools validate input, keep secrets out of the conversation and fence content that came from the scanned app.',
  'Where the NightVision skills are installed, load the matching one before the first call: scan-configuration to set up a scan, app-security-scan to scan an app you are building, scan-triage for results, scan-report for a shareable report, source-intelligence for API specs, verify-fix to retest a finding.',
  'For an authenticated scan, log in as a dedicated scan account that has representative data, check the login before the full scan, and for a single-page app scan both the app host and its API host.',
].join(' ');

/**
 * Create and configure a new MCP server instance
 * @returns Configured MCP server
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "NightVision Scanner",
    version: packageVersion(),
  }, {
    capabilities: {
      tools: {},
    },
    instructions: SERVER_INSTRUCTIONS,
  });

  return server;
}

/**
 * Connect the MCP server to stdio transport
 * @param server MCP server instance
 * @returns Promise resolving when connected
 */
export async function connectServer(server: McpServer): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("NightVision MCP Server running...");
} 
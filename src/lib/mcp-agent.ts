import { Agent, run, MCPServerSSE, MemorySession, createMCPToolStaticFilter } from '@openai/agents';

const sessions = new Map<string, MemorySession>();

let mcpServer: MCPServerSSE | null = null;
let connecting: Promise<void> | null = null;

function getSession(email: string): MemorySession {
  if (!sessions.has(email)) {
    sessions.set(email, new MemorySession({ sessionId: email }));
  }
  return sessions.get(email)!;
}

async function ensureMcpServer(): Promise<MCPServerSSE> {
  if (mcpServer) return mcpServer;

  if (connecting) {
    await connecting;
    return mcpServer!;
  }

  connecting = (async () => {
    const server = new MCPServerSSE({
      url: process.env.CPM_MCP_URL || '',
      name: 'Backend',
      cacheToolsList: true,
      toolFilter: process.env.ALLOWED_TOOLS
        ? createMCPToolStaticFilter({
            allowed: process.env.ALLOWED_TOOLS.split(',').map(t => t.trim()),
          })
        : undefined,
      requestInit: {
        headers: {
          'X-User-Email': process.env.USER_EMAIL || '',
          'Authorization': `Bearer ${process.env.AUTHORIZATION_TOKEN || ''}`,
        },
      },
    });
    await server.connect();
    mcpServer = server;
  })();

  await connecting;
  connecting = null;
  return mcpServer!;
}

export async function chat(email: string, userInput: string): Promise<string> {
  const server = await ensureMcpServer();
  const session = getSession(email);

  // Trim history to last 8 items to reduce token usage
  const history = await session.getItems();
  if (history.length > 8) {
    const recent = history.slice(-8);
    await session.clearSession();
    await session.addItems(recent);
  }

  const agent = new Agent({
    name: 'MCP Assistant',
    instructions: 'Use MCP tools to answer questions.',
    mcpServers: [server],
    model: 'gpt-4o-mini',
  });

  const result = await run(agent, userInput, { session });
  return (result.finalOutput ?? String(result)) as string;
}

export async function getChatHistory(email: string) {
  const session = getSession(email);
  return session.getItems();
}

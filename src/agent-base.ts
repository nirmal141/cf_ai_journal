// base agent class following cloudflare agents sdk patterns
// built on top of durable objects for robust state management

export interface AgentState {
  [key: string]: any;
}

export abstract class Agent<E = any, S extends AgentState = AgentState> implements DurableObject {
  protected state: DurableObjectState;
  protected env: E;
  protected agentState: S;
  private initialized = false;

  constructor(state: DurableObjectState, env: E) {
    this.state = state;
    this.env = env;
    this.agentState = {} as S;
  }

  // lifecycle method called when agent starts
  abstract onStart(): void | Promise<void>;

  // initialize agent
  private async initialize() {
    if (this.initialized) return;

    // load persisted state
    const savedState = await this.state.storage.get<S>('agent_state');
    if (savedState) {
      this.agentState = savedState;
    }

    // call user-defined onstart
    await this.onStart();
    this.initialized = true;
  }

  // main fetch handler for durable object
  async fetch(request: Request): Promise<Response> {
    await this.initialize();

    const url = new URL(request.url);
    const path = url.pathname;

    // handle callable method invocations
    if (path.startsWith('/api/call/')) {
      const methodName = path.replace('/api/call/', '');
      return this.handleCallable(methodName, request);
    }

    // handle websocket upgrades
    if (request.headers.get('Upgrade') === 'websocket') {
      return this.handleWebSocket(request);
    }

    return new Response('Not found', { status: 404 });
  }

  // handle callable method invocations
  private async handleCallable(methodName: string, request: Request): Promise<Response> {
    try {
      const args = request.method === 'POST' ? await request.json() : [];
      const method = (this as any)[methodName];

      if (typeof method !== 'function') {
        return new Response(JSON.stringify({ error: 'Method not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const result = await method.apply(this, Array.isArray(args) ? args : [args]);

      return new Response(JSON.stringify({ result }), {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      return new Response(
        JSON.stringify({ error: (error as Error).message }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  }

  // handle websocket connections
  private handleWebSocket(request: Request): Response {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.state.acceptWebSocket(server);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  // get all connected websockets
  protected getWebSockets(): WebSocket[] {
    return this.state.getWebSockets();
  }

  // broadcast message to all connected clients
  protected broadcast(message: any): void {
    const data = typeof message === 'string' ? message : JSON.stringify(message);
    this.getWebSockets().forEach((ws) => {
      ws.send(data);
    });
  }

  // get current agent state
  protected get currentState(): S {
    return this.agentState;
  }

  // set agent state (persists to storage)
  protected async setState(newState: Partial<S>): Promise<void> {
    this.agentState = { ...this.agentState, ...newState };
    await this.state.storage.put('agent_state', this.agentState);
  }

  // sql-like storage access
  protected get sql() {
    return {
      exec: async (query: string, ...params: any[]) => {
        // simple sql emulation using storage
        if (query.includes('CREATE TABLE')) {
          return; // no-op for create table
        }

        if (query.includes('INSERT INTO')) {
          const tableName = query.match(/INSERT INTO (\w+)/)?.[1] || 'default';
          const key = `sql_${tableName}_${params[0]}`;
          await this.state.storage.put(key, params);
        }

        if (query.includes('DELETE FROM')) {
          const tableName = query.match(/DELETE FROM (\w+)/)?.[1] || 'default';
          const keys = await this.state.storage.list({ prefix: `sql_${tableName}_` });
          await this.state.storage.delete(Array.from(keys.keys()));
        }

        if (query.includes('SELECT')) {
          const tableName = query.match(/FROM (\w+)/)?.[1] || 'default';
          const entries = await this.state.storage.list<any>({ prefix: `sql_${tableName}_` });
          return Array.from(entries.values());
        }

        return [];
      },
    };
  }
}

// decorator for callable methods (no-op, just for api compatibility)
export function callable() {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    return descriptor;
  };
}


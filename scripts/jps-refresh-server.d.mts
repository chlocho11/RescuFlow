import type { IncomingMessage, ServerResponse } from 'node:http';

export function monitoringRefreshPlugin(): {
  name: string;
  configureServer(server: {
    middlewares: {
      use(handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void): unknown;
    };
  }): void;
};

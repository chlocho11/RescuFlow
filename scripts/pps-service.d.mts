import type { IncomingMessage, ServerResponse } from 'node:http';
export function configuredPpsExplanation(): ((options: unknown[]) => Promise<unknown>) | undefined;
export const ppsExplanationStorage: {read(key:string):Promise<unknown>;write(key:string,reasons:unknown):Promise<void>};
export function ppsPlugin(options?: { explain?: (options: unknown[]) => Promise<unknown>;explanationStorage?:typeof ppsExplanationStorage }): {
  name: string;
  configureServer(server: { middlewares: { use(handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void): unknown } }): void;
};

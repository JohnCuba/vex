import fs from 'node:fs/promises';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { RouteHandler } from './interface';

export class StaticHandler implements RouteHandler {
  handleRequest = async (
    filePath: unknown,
    _routeKey: string,
    _req: FastifyRequest,
    rep: FastifyReply,
  ): Promise<void> => {
    const content = await fs.readFile(filePath as string);
    rep.header('Content-Type', 'text/html').send(content);
  };
}

import path from 'node:path';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Controller, type PreparedRoute } from '@src/controller';
import { CoreServer, normalizePathname, type FastifyApp } from './core.server';

export class ProdServer extends CoreServer {
  static create = async () => {
    const fastify = await this.createFastify();
    const staticServer = await this.createStaticServer();
    fastify.register(staticServer, {
      root: path.join(process.cwd(), 'dist', 'client', 'assets'),
      prefix: '/assets/',
    });

    const controller = await Controller.create();
    const server = new ProdServer(fastify, controller);
    await server.warmUp();
    return server;
  }

  protected constructor(
    protected override fastify: FastifyApp,
    protected override controller: Controller,
  ) {
    super(fastify, controller)
  }

  private preparedRoutes = new Map<string, PreparedRoute>();

  // Prod has no live Vite dev server, so route modules are static once built —
  // resolve every route's handler once at boot instead of per-request.
  private warmUp = async (): Promise<void> => {
    for (const route of this.controller.router.getRoutes()) {
      this.preparedRoutes.set(route.routeKey, await this.controller.prepareRoute(route));
    }
  };

  protected override dispatch = async (req: FastifyRequest, rep: FastifyReply): Promise<void> => {
    const pathname = normalizePathname(req.url);
    const match = this.controller.router.match(pathname);

    if (!match) {
      return this.controller.handleNotFound(req, rep);
    }

    (req.params as Record<string, string>) = match.params;

    const prepared = this.preparedRoutes.get(match.routeKey);
    if (!prepared) {
      // Shouldn't happen — every entry from getRoutes() is warmed in warmUp() —
      // fall back to the lazy path rather than fail the request outright.
      return this.controller.handle(match)(req, rep);
    }

    return prepared.handler(req, rep);
  };
}

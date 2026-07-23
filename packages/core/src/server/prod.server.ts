import path from 'node:path';
import type { Route } from '@src/router';
import { Controller } from '@src/controller';
import { CoreServer, toFastifyPath, wrapCatchAll, type FastifyApp } from "./core.server";

export class ProdServer extends CoreServer {
  private static createStaticServer = async () => {
    return (await import('@fastify/static')).default;
  };

  static create = async () => {
    const fastify = await this.createFastify();
    const staticServer = await this.createStaticServer();
    fastify.register(staticServer, {
      root: path.join(process.cwd(), 'dist', 'client', 'assets'),
      prefix: '/assets/',
    });

    const controller = await Controller.create();

    return new ProdServer(fastify, controller);
  }

  protected constructor(
    protected override fastify: FastifyApp,
    protected override controller: Controller,
  ) {
    super(fastify, controller)
  }

  protected override registerRoute = async (route: Route): Promise<void> => {
    const prepared = await this.controller.prepareRoute(route);
    const url = toFastifyPath(route.pathname);
    const handler = wrapCatchAll(route.catchAllParam, prepared.handler);

    if (prepared.kind === 'api') {
      this.fastify.route({ method: prepared.methods, url, handler });
    } else {
      this.fastify.all(url, handler);
    }
  };
}

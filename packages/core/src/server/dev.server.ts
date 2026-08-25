import path from 'node:path';
import type { ViteDevServer } from 'vite';
import fastifyMiddie from '@fastify/middie';
import * as Container from '@src/container';
import { Controller } from '@src/controller';
import { CoreServer, type FastifyApp } from "./core.server";

export class DevServer extends CoreServer {
  private static createViteDevServer = async (): Promise<ViteDevServer> => {
    const appConfig = Container.inject('appConfig');
    const { createServer } = await import('vite');
    return createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      ...appConfig.vite,
    });
  };

  protected constructor(
    protected override fastify: FastifyApp,
    protected override controller: Controller,
    protected viteDevServer: ViteDevServer,
  ) {
    super(fastify, controller)
  }

  static create = async () => {
    const fastify = await this.createFastify();
    const staticServer = await this.createStaticServer();
    fastify.register(staticServer, {
      root: path.join(process.cwd(), 'assets'),
      prefix: '/assets/',
    });
    const viteDevServer = await this.createViteDevServer();
    const controller = await Controller.create(viteDevServer);

    return new DevServer(fastify, controller, viteDevServer);
  };

  protected override attachMiddleware = async (fastify: FastifyApp): Promise<void> => {
    await fastify.register(fastifyMiddie);
    fastify.use(this.viteDevServer.middlewares);
  };

  override stop = async () => {
    await this.fastify.close();
    await this.viteDevServer.close();
  };
}

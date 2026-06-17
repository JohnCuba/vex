import type { ViteDevServer } from 'vite';
import type {
  FastifyInstance,
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyTypeProviderDefault,
} from 'fastify';
import * as Container from '@src/container';
import * as Logger from '@src/logger';
import { Router } from '@src/router';
import { Controller } from '@src/controller';
import { CoreServer } from "./core.server";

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
    protected override fastify: FastifyInstance<
      RawServerDefault,
      RawRequestDefaultExpression,
      RawReplyDefaultExpression,
      Logger.Logger,
      FastifyTypeProviderDefault
    >,
    protected override controller: Controller,
    protected viteDevServer: ViteDevServer,
  ) {
    super(fastify, controller)
  }

  static create = async () => {
    const fastify = await this.createFastify();

    const viteDevServer = await this.createViteDevServer();
    if (viteDevServer) fastify.use(viteDevServer.middlewares);

    const router = await Router.create(viteDevServer);

    const controller = new Controller({ viteDevServer, router });

    return new DevServer(fastify, controller, viteDevServer);
  };

  override stop = async () => {
    await this.fastify.close();
    await this.viteDevServer.close();
  };
}

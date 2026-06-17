import path from 'node:path';
import type {
  FastifyInstance,
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyTypeProviderDefault,
} from 'fastify';
import { Router } from '@src/router';
import { Controller } from '@src/controller';
import * as Logger from '@src/logger';
import { CoreServer } from "./core.server";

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

    const router = await Router.create(null);

    const controller = new Controller({ viteDevServer: null, router });

    return new ProdServer(fastify, controller);
  }

  protected constructor(
    protected override fastify: FastifyInstance<
      RawServerDefault,
      RawRequestDefaultExpression,
      RawReplyDefaultExpression,
      Logger.Logger,
      FastifyTypeProviderDefault
    >,
    protected override controller: Controller,
  ) {
    super(fastify, controller)
  }
}

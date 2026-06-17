import Fastify, {
  type FastifyInstance,
  type RawServerDefault,
  type RawRequestDefaultExpression,
  type RawReplyDefaultExpression,
  type FastifyTypeProviderDefault,
} from 'fastify';
import fastifyMiddie from '@fastify/middie';
import * as Container from '@src/container';
import * as Logger from '@src/logger';
import { Controller } from '@src/controller';

export class CoreServer {
  protected static createFastify = async () => {
    const fastify = Fastify({
      loggerInstance: Container.inject('logger'),
    });
    await fastify.register(fastifyMiddie);
    return fastify;
  };

  protected constructor(
    protected fastify: FastifyInstance<
      RawServerDefault,
      RawRequestDefaultExpression,
      RawReplyDefaultExpression,
      Logger.Logger,
      FastifyTypeProviderDefault
    >,
    protected controller: Controller,
  ) {}

  start = async () => {
    try {
      const appConfig = Container.inject('appConfig');
      this.fastify.all('/*', this.controller.handleRequest);
      await this.fastify.listen({ port: appConfig.port });
    } catch (err) {
      this.fastify.log.error(err);
      process.exit(1);
    }
  };

  stop = async () => {
    await this.fastify.close();
  };
}

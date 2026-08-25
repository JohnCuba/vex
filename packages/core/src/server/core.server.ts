import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
  type RawServerDefault,
  type RawRequestDefaultExpression,
  type RawReplyDefaultExpression,
  type FastifyTypeProviderDefault,
} from 'fastify';
import * as Container from '@src/container';
import * as Logger from '@src/logger';
import { Controller } from '@src/controller';
import type { Route } from '@src/router';

type FastifyHandler = (req: FastifyRequest, rep: FastifyReply) => Promise<unknown> | unknown;

export type FastifyApp = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  Logger.Logger,
  FastifyTypeProviderDefault
>;

const CATCH_ALL_SEGMENT = /^\[\.\.\.(.+)\]$/;
const DYNAMIC_SEGMENT = /^\[(.+)\]$/;

export const toFastifyPath = (pathname: string): string => {
  if (pathname === '/') return '/';
  return pathname
    .split('/')
    .map((segment) => {
      if (CATCH_ALL_SEGMENT.test(segment)) return '*';
      const dynamic = segment.match(DYNAMIC_SEGMENT);
      if (dynamic?.[1]) return `:${dynamic[1]}`;
      return segment;
    })
    .join('/');
};

export const wrapCatchAll = (
  catchAllParam: string | undefined,
  handler: FastifyHandler,
): FastifyHandler => {
  if (!catchAllParam) return handler;
  return async (req, rep) => {
    const params = req.params as Record<string, string>;
    params[catchAllParam] = params['*'] ?? '';
    return handler(req, rep);
  };
};

export class CoreServer {
  protected static createFastify = async (): Promise<FastifyApp> => {
    return Fastify({
      loggerInstance: Container.inject('logger'),
      routerOptions: { ignoreTrailingSlash: true },
    });
  };

  protected constructor(
    protected fastify: FastifyApp,
    protected controller: Controller,
  ) {}

  protected attachMiddleware = async (_fastify: FastifyApp): Promise<void> => {};

  protected static createStaticServer = async () => {
    return (await import('@fastify/static')).default;
  };

  protected registerRoute = async (route: Route): Promise<void> => {
    const handler = wrapCatchAll(route.catchAllParam, this.controller.handle(route));
    this.fastify.all(toFastifyPath(route.pathname), handler);
  };

  protected registerRoutes = async (): Promise<void> => {
    for (const route of this.controller.router.getRoutes()) {
      await this.registerRoute(route);
    }
    this.fastify.setNotFoundHandler(this.controller.handleNotFound);
    this.fastify.setErrorHandler(this.controller.handleError);
  };

  private reloading = false;
  protected reload = async () => {
    if (this.reloading) return;
    this.reloading = true;
    const logger = Container.inject('logger');
    try {
      logger.info('routes changed — reloading server');
      const appConfig = Container.inject('appConfig');
      await this.fastify.close();
      this.fastify = await CoreServer.createFastify();
      await this.attachMiddleware(this.fastify);
      await this.registerRoutes();
      await this.fastify.listen({ port: appConfig.port, host: appConfig.host });
      logger.info(`server reloaded on port ${appConfig.port}`);
    } finally {
      this.reloading = false;
    }
  };

  start = async () => {
    try {
      const appConfig = Container.inject('appConfig');
      await this.attachMiddleware(this.fastify);
      await this.registerRoutes();
      this.controller.router.onChange(this.reload);
      await this.fastify.listen({ port: appConfig.port, host: appConfig.host });
    } catch (err) {
      this.fastify.log.error(err);
      process.exit(1);
    }
  };

  stop = async () => {
    await this.fastify.close();
  };
}

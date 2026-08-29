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

export type FastifyApp = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  Logger.Logger,
  FastifyTypeProviderDefault
>;

// Fastify only ever sees one wildcard route now (see registerRoutes), so it can
// no longer normalize trailing slashes for us — vex has to do it itself.
export const normalizePathname = (url: string): string => {
  const pathname = url.split('?')[0] || '/';
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
};

export class CoreServer {
  protected static createFastify = async (): Promise<FastifyApp> => {
    return Fastify({
      loggerInstance: Container.inject('logger'),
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

  // Resolves the request against the rou3-backed router and delegates to the
  // matched route's handler. This is the single entry point registered with
  // Fastify (see registerRoutes) — route storage/ranking lives entirely in
  // controller.router now, not in Fastify's own router.
  protected dispatch = async (req: FastifyRequest, rep: FastifyReply): Promise<void> => {
    const pathname = normalizePathname(req.url);
    const match = this.controller.router.match(pathname);

    if (!match) {
      return this.controller.handleNotFound(req, rep);
    }

    (req.params as Record<string, string>) = match.params;
    return this.controller.handle(match)(req, rep);
  };

  protected registerRoutes = async (): Promise<void> => {
    this.fastify.all('/*', this.dispatch);
    this.fastify.setNotFoundHandler(this.controller.handleNotFound);
    this.fastify.setErrorHandler(this.controller.handleError);
  };

  start = async () => {
    try {
      const appConfig = Container.inject('appConfig');
      await this.attachMiddleware(this.fastify);
      await this.registerRoutes();
      // The Fastify route table never changes after start — only the rou3
      // RouterContext that `dispatch` reads does (DevRouter swaps it in place
      // on file changes), so there's nothing left to react to here beyond a log line.
      this.controller.router.onChange(() => {
        Container.inject('logger').info('routes changed');
      });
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

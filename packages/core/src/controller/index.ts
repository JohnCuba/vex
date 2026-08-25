import type { FastifyError, FastifyReply, FastifyRequest, HTTPMethods } from 'fastify';
import type { ViteDevServer } from 'vite';
import { Router, type Route } from '@src/router';
import { FrameworkHandler } from './handlers/framework.handler';
import { ApiHandler } from './handlers/api.handler';
import { renderErrorPage } from './templates/error.template';
import { loadModule } from '@src/loader';
import { isAPIRouteModule, isHTMLRoute } from '@src/types';
import { StaticHandler } from './handlers/static.handler';

type FastifyHandler = (req: FastifyRequest, rep: FastifyReply) => Promise<void>;

export type PreparedRoute =
  | { kind: 'api'; methods: HTTPMethods[]; handler: FastifyHandler }
  | { kind: 'framework'; handler: FastifyHandler }
  | { kind: 'static'; handler: FastifyHandler };

export class Controller {
  private errorModuleCache = new Map<string, unknown>();

  private constructor(
    public router: Router,
    private frameworkHandler: FrameworkHandler,
    private apiHandler: ApiHandler,
    private staticHandler: StaticHandler,
    private viteDevServer?: ViteDevServer,
  ) {}

  static create = async (viteDevServer?: ViteDevServer) => {
    return new Controller(
      await Router.create(viteDevServer),
      new FrameworkHandler(viteDevServer),
      new ApiHandler(),
      new StaticHandler(),
      viteDevServer,
    )
  }

  // Dynamic imports resolve fast once Node's module cache is warm, but on
  // production's hot 404/500 path (e.g. bots probing dead links) that's still
  // a promise + map lookup we can skip entirely by caching the resolved module.
  // Dev is excluded so Vite's HMR keeps seeing edits to error pages.
  private loadErrorModule = async (filePath: string) => {
    if (!this.viteDevServer) {
      const cached = this.errorModuleCache.get(filePath);
      if (cached) return cached;
    }

    const handlerModule = await loadModule(filePath, this.viteDevServer);
    if (!this.viteDevServer) this.errorModuleCache.set(filePath, handlerModule);
    return handlerModule;
  };

  private renderError = async (
    status: number,
    message: string,
    req: FastifyRequest,
    rep: FastifyReply,
  ) => {
    const pathname = req.url.split('?')[0] || '/';
    const errorRoute = this.router.getErrorRoute(pathname, status);

    if (errorRoute) {
      try {
        const handlerModule = await this.loadErrorModule(errorRoute.filePath);
        rep.status(status);
        return await this.frameworkHandler.handleRequest(handlerModule, errorRoute.routeKey, req, rep);
      } catch (err) {
        req.log.error(err, `failed to render custom ${status} page at "${errorRoute.filePath}"`);
      }
    }

    return rep.status(status).header('Content-Type', 'text/html').send(renderErrorPage(status, message));
  };

  handleNotFound = async (req: FastifyRequest, rep: FastifyReply) => {
    return this.renderError(404, 'Not found', req, rep);
  };

  handleError = async (err: FastifyError, req: FastifyRequest, rep: FastifyReply) => {
    const status = err.statusCode ?? 500;
    req.log.error(err);
    const message = status === 500 ? 'Internal Server Error' : err.message;
    return this.renderError(status, message, req, rep);
  };

  handle = (route: Route) => async (req: FastifyRequest, rep: FastifyReply) => {
    if (isHTMLRoute(route.filePath)) {
      return this.staticHandler.handleRequest(route.filePath, route.routeKey, req, rep)
    }

    const handlerModule = await loadModule(route.filePath, this.viteDevServer);

    if (isAPIRouteModule(handlerModule)) {
      return this.apiHandler.handleRequest(handlerModule, route.routeKey, req, rep);
    }
    return this.frameworkHandler.handleRequest(handlerModule, route.routeKey, req, rep);
  };

  prepareRoute = async (route: Route): Promise<PreparedRoute> => {
    if (isHTMLRoute(route.filePath)) {
      return {
        kind: 'static',
        handler: (req, rep) =>
          this.staticHandler.handleRequest(route.filePath, route.routeKey, req, rep),
      };
    }

    const handlerModule = await loadModule(route.filePath, this.viteDevServer);

    if (isAPIRouteModule(handlerModule)) {
      const methods = Object.keys(handlerModule.default.handlers).map(
        (m) => m.toUpperCase() as HTTPMethods,
      );
      return {
        kind: 'api',
        methods,
        handler: (req, rep) =>
          this.apiHandler.handleRequest(handlerModule, route.routeKey, req, rep),
      };
    }

    return {
      kind: 'framework',
      handler: (req, rep) =>
        this.frameworkHandler.handleRequest(handlerModule, route.routeKey, req, rep),
    };
  };
}

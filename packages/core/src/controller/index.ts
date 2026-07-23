import type { FastifyReply, FastifyRequest, HTTPMethods } from 'fastify';
import type { ViteDevServer } from 'vite';
import { Router, type Route } from '@src/router';
import { FrameworkHandler } from './handlers/framework.handler';
import { ApiHandler } from './handlers/api.handler';
import { loadModule } from '@src/loader';
import { isAPIRouteModule } from '@src/types';

type FastifyHandler = (req: FastifyRequest, rep: FastifyReply) => Promise<void>;

export type PreparedRoute =
  | { kind: 'api'; methods: HTTPMethods[]; handler: FastifyHandler }
  | { kind: 'framework'; handler: FastifyHandler };

export class Controller {
  private constructor(
    public router: Router,
    private frameworkHandler: FrameworkHandler,
    private apiHandler: ApiHandler,
    private viteDevServer?: ViteDevServer,
  ) {}

  static create = async (viteDevServer?: ViteDevServer) => {
    return new Controller(
      await Router.create(viteDevServer),
      new FrameworkHandler(viteDevServer),
      new ApiHandler(),
      viteDevServer,
    )
  }

  handleNotFound = async (_req: FastifyRequest, rep: FastifyReply) => {
    return rep.status(404).send('Not found');
  };

  handle = (route: Route) => async (req: FastifyRequest, rep: FastifyReply) => {
    const handlerModule = await loadModule(route.filePath, this.viteDevServer);

    if (isAPIRouteModule(handlerModule)) {
      return this.apiHandler.handleRequest(handlerModule, route.routeKey, req, rep);
    }
    return this.frameworkHandler.handleRequest(handlerModule, route.routeKey, req, rep);
  };

  prepareRoute = async (route: Route): Promise<PreparedRoute> => {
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

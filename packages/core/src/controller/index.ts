import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ViteDevServer } from 'vite';
import { Router } from '@src/router';
import { FrameworkHandler } from './handlers/framework.handler';
import { ApiHandler } from './handlers/api.handler';
import { loadModule } from '@src/loader';
import { isAPIRouteModule } from '@src/types';

export class Controller {
  private constructor(
    private router: Router,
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

  handleRequest = async (req: FastifyRequest, rep: FastifyReply) => {
    const url = req.url.split('?')[0];
    if (!url) return this.handleNotFound(req, rep);

    const match = this.router.match(url);
    if (!match) return this.handleNotFound(req, rep);

    req.params = match.params;

    const handlerModule = await loadModule(match.filePath, this.viteDevServer);

    if (isAPIRouteModule(handlerModule)) {
      return this.apiHandler.handleRequest(handlerModule, match.filePath, req, rep);
    } else {
      return this.frameworkHandler.handleRequest(handlerModule, match.filePath, req, rep);
    }
  };
}

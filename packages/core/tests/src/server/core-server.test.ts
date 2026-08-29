import Fastify from 'fastify';
import { CoreServer, normalizePathname, type FastifyApp } from '@src/server/core.server';
import type { Controller } from '@src/controller';

// CoreServer's constructor is protected — this subclass exists purely to
// construct/drive it directly in tests, and to reach the protected
// registerRoutes() without touching the real Vite/env-aware factories.
class TestServer extends CoreServer {
  constructor(fastify: FastifyApp, controller: Controller) {
    super(fastify, controller);
  }

  register = async () => {
    await this.registerRoutes();
  };
}

describe('normalizePathname', () => {
  it('keeps the root path as-is', () => {
    expect(normalizePathname('/')).toEqual('/');
  });

  it('strips a query string', () => {
    expect(normalizePathname('/users?x=1')).toEqual('/users');
  });

  it('strips a single trailing slash on non-root paths', () => {
    expect(normalizePathname('/users/')).toEqual('/users');
  });

  it('leaves a path without a trailing slash untouched', () => {
    expect(normalizePathname('/users/42')).toEqual('/users/42');
  });
});

describe('CoreServer dispatch', () => {
  const makeController = (matchResult: unknown) => {
    const innerHandler = vi.fn(async (req: any, rep: any) => {
      rep.status(200).send('handled:' + JSON.stringify(req.params));
    });
    const handle = vi.fn(() => innerHandler);
    const handleNotFound = vi.fn(async (_req: any, rep: any) => {
      rep.status(404).send('not found');
    });
    const controller = {
      router: { match: vi.fn(() => matchResult) },
      handle,
      handleNotFound,
      handleError: vi.fn(),
    } as unknown as Controller;

    return { controller, innerHandler };
  };

  it('normalizes the path, matches a route, and forwards params to the handler', async () => {
    const match = { filePath: '/x', routeKey: 'routes/x', params: { id: '42', slug: 'a/b' } };
    const { controller, innerHandler } = makeController(match);
    const fastify = Fastify() as unknown as FastifyApp;
    const server = new TestServer(fastify, controller);
    await server.register();

    const res = await fastify.inject({ method: 'GET', url: '/users/42/' });

    expect(res.statusCode).toEqual(200);
    expect(controller.router.match).toHaveBeenCalledWith('/users/42');
    expect(controller.handle).toHaveBeenCalledWith(match);
    expect(innerHandler).toHaveBeenCalled();
    expect(res.body).toEqual('handled:' + JSON.stringify(match.params));
  });

  it('falls back to handleNotFound when nothing matches', async () => {
    const { controller } = makeController(undefined);
    const fastify = Fastify() as unknown as FastifyApp;
    const server = new TestServer(fastify, controller);
    await server.register();

    const res = await fastify.inject({ method: 'GET', url: '/nope' });

    expect(res.statusCode).toEqual(404);
    expect(controller.handleNotFound).toHaveBeenCalled();
    expect(controller.handle).not.toHaveBeenCalled();
  });
});

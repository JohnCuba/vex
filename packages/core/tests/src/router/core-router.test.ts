import path from 'node:path';
import { buildRegistryFromManifest, type RouteRegistry } from '@src/router/registry';
import { CoreRouter } from '@src/router/core.router';

// CoreRouter's constructor is protected (only Router/DevRouter/ProdRouter create
// instances); this thin subclass exists purely to construct it in tests.
class TestRouter extends CoreRouter {
  constructor(registry: RouteRegistry) {
    super(registry);
  }
}

describe('CoreRouter', () => {
  describe('match', () => {
    it('returns the matched route with params', () => {
      const registry = buildRegistryFromManifest(
        { 'users/[id]': 'users-id.js' },
        '/dist',
        'routes',
      );
      const router = new TestRouter(registry);

      expect(router.match('/users/42')).toEqual({
        filePath: path.join('/dist', 'users-id.js'),
        routeKey: 'routes/users/[id]',
        params: { id: '42' },
      });
    });

    it('returns undefined when nothing matches', () => {
      const registry = buildRegistryFromManifest({ index: 'index.js' }, '/dist', 'routes');
      const router = new TestRouter(registry);

      expect(router.match('/nope')).toBeUndefined();
    });
  });

  describe('getErrorRoute', () => {
    const registry = buildRegistryFromManifest(
      { _404: 'root-404.js', 'users/_404': 'users-404.js' },
      '/dist',
      'routes',
    );
    const router = new TestRouter(registry);

    it('falls back to the root _404 when no closer one is declared', () => {
      expect(router.getErrorRoute('/posts/1', 404)?.routeKey).toEqual('routes/_404');
    });

    it('prefers a nested _404 over the root one for paths under its directory', () => {
      expect(router.getErrorRoute('/users/1', 404)?.routeKey).toEqual('routes/users/_404');
    });

    it('does not leak a sibling directory error page to an unrelated directory', () => {
      // /posts has no _404 of its own and no relation to /users — it must fall
      // back to root, never pick up users' nested page.
      expect(router.getErrorRoute('/posts/1', 404)?.routeKey).not.toEqual('routes/users/_404');
    });
  });

  describe('getErrorRoute (multi-level nesting)', () => {
    const registry = buildRegistryFromManifest(
      { _404: 'root.js', 'users/_404': 'users.js', 'users/1/_404': 'users-1.js' },
      '/dist',
      'routes',
    );
    const router = new TestRouter(registry);

    it('picks the deepest declared ancestor for a path under it', () => {
      expect(router.getErrorRoute('/users/1/2/3', 404)?.routeKey).toEqual('routes/users/1/_404');
    });

    it('falls back one level when the deepest directory has no page of its own', () => {
      expect(router.getErrorRoute('/users/9/2/3', 404)?.routeKey).toEqual('routes/users/_404');
    });

    it('falls back to root when unrelated to any declared directory', () => {
      expect(router.getErrorRoute('/other/2/3', 404)?.routeKey).toEqual('routes/_404');
    });
  });
});

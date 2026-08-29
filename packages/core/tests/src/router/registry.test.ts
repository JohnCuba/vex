import path from 'node:path';
import { findRoute } from 'rou3';
import { buildRegistry, buildRegistryFromManifest } from '@src/router/registry';

describe('registry', () => {
  describe('buildRegistryFromManifest', () => {
    it('resolves a static route', () => {
      const registry = buildRegistryFromManifest({ index: 'index.js' }, '/dist', 'routes');
      const match = findRoute(registry.router, '', '/');

      expect(match?.data.routeKey).toEqual('routes/index');
    });

    it('resolves a [param] dynamic route and extracts the param', () => {
      const registry = buildRegistryFromManifest(
        { 'users/[id]': 'users-id.js' },
        '/dist',
        'routes',
      );
      const match = findRoute(registry.router, '', '/users/42');

      expect(match?.data.routeKey).toEqual('routes/users/[id]');
      expect(match?.params).toEqual({ id: '42' });
    });

    it('resolves a [...param] catch-all route and captures the full remainder', () => {
      const registry = buildRegistryFromManifest(
        { 'docs/[...slug]': 'docs.js' },
        '/dist',
        'routes',
      );
      const match = findRoute(registry.router, '', '/docs/a/b/c');

      expect(match?.data.routeKey).toEqual('routes/docs/[...slug]');
      expect(match?.params).toEqual({ slug: 'a/b/c' });
    });

    it('prefers a static sibling over a dynamic one at the same depth', () => {
      const registry = buildRegistryFromManifest(
        { 'users/me': 'users-me.js', 'users/[id]': 'users-id.js' },
        '/dist',
        'routes',
      );
      const match = findRoute(registry.router, '', '/users/me');

      expect(match?.data.routeKey).toEqual('routes/users/me');
    });

    it('routes _NNN error files into the errors router instead of the main one', () => {
      const registry = buildRegistryFromManifest(
        { _404: 'root-404.js', 'blog/_404': 'blog-404.js', _500: 'root-500.js' },
        '/dist',
        'routes',
      );

      expect(findRoute(registry.router, '', '/_404')).toBeUndefined();
      expect(registry.routes).toEqual([]);
      expect(findRoute(registry.errors, '404', '/other')?.data.routeKey).toEqual('routes/_404');
      expect(findRoute(registry.errors, '404', '/blog/1')?.data.routeKey).toEqual(
        'routes/blog/_404',
      );
      expect(findRoute(registry.errors, '500', '/other')?.data.routeKey).toEqual('routes/_500');
    });
  });

  describe('buildRegistry (filesystem)', () => {
    const fixturesDir = path.join(import.meta.dirname, '../../fixtures/routes');

    it('produces the same shape as buildRegistryFromManifest for a real directory', async () => {
      const registry = await buildRegistry(fixturesDir);

      expect(findRoute(registry.router, '', '/')?.data.routeKey).toEqual('routes/index');
      expect(findRoute(registry.router, '', '/users/42')?.params).toEqual({ id: '42' });
      expect(findRoute(registry.router, '', '/docs/a/b')?.params).toEqual({ slug: 'a/b' });
      expect(findRoute(registry.errors, '404', '/other')?.data.routeKey).toEqual('routes/_404');
      expect(findRoute(registry.errors, '404', '/blog/1')?.data.routeKey).toEqual(
        'routes/blog/_404',
      );
    });
  });
});

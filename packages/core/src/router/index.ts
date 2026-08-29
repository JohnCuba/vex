import type { ViteDevServer } from 'vite';
import { CoreRouter } from './core.router';
import * as Container from '@src/container';

export type { RouteMatch } from './core.router';
export type { RouteData } from './registry';

export class Router extends CoreRouter {
  static create = async (viteDevServer?: ViteDevServer): Promise<CoreRouter> => {
    const env = Container.inject('env');
    if (env.mode === 'development') {
      if (!viteDevServer) throw new Error('viteDevServer is required in development');
      return (await import('./dev.router')).DevRouter.create(viteDevServer);
    }
    return (await import('./prod.router')).ProdRouter.create();
  };
}

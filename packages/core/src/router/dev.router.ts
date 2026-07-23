import type { ViteDevServer } from 'vite';
import { CoreRouter } from './core.router';
import { buildRegistry } from './registry';
import * as Container from '@src/container';

export class DevRouter extends CoreRouter {
  static async create(viteDevServer: ViteDevServer): Promise<DevRouter> {
    const appConfig = Container.inject('appConfig');
    const registry = await buildRegistry(appConfig.paths.routes);
    const router = new DevRouter(registry);

    let timer: NodeJS.Timeout | null = null;
    const inRoutesDir = (filePath: string) => filePath.startsWith(appConfig.paths.routes);

    const rebuild = (filePath: string) => {
      if (!inRoutesDir(filePath)) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        router._registry = await buildRegistry(appConfig.paths.routes);
        for (const listener of router.listeners) {
          await listener();
        }
      }, 50);
    };

    viteDevServer.watcher.on('add', rebuild);
    viteDevServer.watcher.on('addDir', rebuild);
    viteDevServer.watcher.on('unlink', rebuild);
    viteDevServer.watcher.on('unlinkDir', rebuild);

    return router;
  }
}

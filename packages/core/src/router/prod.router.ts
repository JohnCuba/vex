import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { CoreRouter } from './core.router';
import { buildRegistryFromManifest } from './registry';
import { MANIFEST_FILENAME } from '@src/bundler/plugins/routesManifestPlugin';
import * as Container from '@src/container';

export class ProdRouter extends CoreRouter {
  static async create(): Promise<ProdRouter> {
    const appConfig = Container.inject('appConfig');
    const routesDir = appConfig.paths.routes;
    const manifestPath = path.join(routesDir, '..', MANIFEST_FILENAME);

    const manifest = JSON.parse(await readFile(manifestPath, 'utf-8')) as Record<string, string>;
    const registry = buildRegistryFromManifest(
      manifest,
      path.dirname(manifestPath),
      path.basename(routesDir),
    );

    return new ProdRouter(registry);
  }
}

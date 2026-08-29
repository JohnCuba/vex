import path from 'node:path';
import type { UserConfig } from 'vite';
import type { ResolvedAppConfig } from '@src/config';
import { routesPlugin } from './plugins/routesPlugin';
import { routesManifestPlugin } from './plugins/routesManifestPlugin';

export const buildServerViteConfig = async (appConfig: ResolvedAppConfig, routeFiles: string[]): Promise<UserConfig> => {
  return {
    plugins: [
      routesPlugin({ routesDir: appConfig.paths.routes }),
      routesManifestPlugin({ routesDir: appConfig.paths.routes, routeFiles }),
    ],
    build: {
      ssr: true,
      outDir: 'dist/server',
      rolldownOptions: {
        input: [
          appConfig.paths.entryServer,
          ...routeFiles.filter((f) => !f.endsWith('.html')),
        ],
        output: {
          preserveModules: true,
          preserveModulesRoot: path.join(process.cwd(), 'src'),
        },
      },
    },
  };
};

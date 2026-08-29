import type { UserConfig } from 'vite';
import type { ResolvedAppConfig } from '@src/config';
import { routesPlugin } from './plugins/routesPlugin';

export const buildClientViteConfig = async (appConfig: ResolvedAppConfig, routeFiles: string[]): Promise<UserConfig> => {
  return {
    plugins: [routesPlugin({ routesDir: appConfig.paths.routes })],
    build: {
      outDir: 'dist/client',
      ssrManifest: true,
      rolldownOptions: {
        input: appConfig.paths.entryClient,
      },
    },
    experimental: {
      bundledDev: true,
    },
    environments: {
      ssr: {
        isBundled: true,
        build: {
          rolldownOptions: {
            input: [
              appConfig.paths.entryServer,
              ...routeFiles.filter((f) => !f.endsWith('.html')),
            ],
          },
        },
      },
    },
  };
};

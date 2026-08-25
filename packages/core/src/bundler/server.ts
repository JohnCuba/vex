import path from 'node:path';
import fs from 'node:fs/promises';
import type { UserConfig } from 'vite';
import type { ResolvedAppConfig } from '@src/config';
import { routesPlugin } from './plugins/routesPlugin';
import { routesManifestPlugin } from './plugins/routesManifestPlugin';

export const buildServerViteConfig = async (appConfig: ResolvedAppConfig): Promise<UserConfig> => {
  const routeFiles = (
    await fs.readdir(appConfig.paths.routes, { recursive: true, withFileTypes: true })
  )
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

  return {
    plugins: [
      routesPlugin({ routesDir: appConfig.paths.routes }),
      routesManifestPlugin({ routesDir: appConfig.paths.routes, routeFiles }),
    ],
    build: {
      ssr: true,
      outDir: 'dist/server',
      rolldownOptions: {
        // Static .html routes aren't SSR modules — routesManifestPlugin copies
        // them into the output directly instead of compiling them.
        input: [appConfig.paths.entryServer, ...routeFiles.filter((f) => !f.endsWith('.html'))],
        output: {
          preserveModules: true,
          preserveModulesRoot: path.join(process.cwd(), 'src'),
        },
      },
    },
  };
};

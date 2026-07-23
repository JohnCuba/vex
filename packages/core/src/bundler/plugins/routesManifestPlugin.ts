import path from 'node:path';
import type { Plugin } from 'vite';

export const MANIFEST_FILENAME = 'routes-manifest.json';

type RoutesManifestPluginOptions = {
  routesDir: string;
  routeFiles: string[];
};

export const routesManifestPlugin = (options: RoutesManifestPluginOptions): Plugin => {
  const routeFilesSet = new Set(options.routeFiles);

  return {
    name: 'vex:routes-manifest',
    apply: 'build',
    generateBundle(_outputOptions, bundle) {
      const manifest: Record<string, string> = {};

      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const moduleId = chunk.facadeModuleId;
        if (!moduleId || !routeFilesSet.has(moduleId)) continue;

        const key = path
          .relative(options.routesDir, moduleId)
          .split(path.sep)
          .join('/')
          .replace(/\.[^/.]+$/, '');

        manifest[key] = fileName;
      }

      this.emitFile({
        type: 'asset',
        fileName: MANIFEST_FILENAME,
        source: JSON.stringify(manifest, null, 2),
      });
    },
  };
};

import path from 'node:path';
import fs from 'node:fs/promises';
import type { Plugin } from 'vite';

export const MANIFEST_FILENAME = 'routes-manifest.json';

type RoutesManifestPluginOptions = {
  routesDir: string;
  routeFiles: string[];
};

const routeKeyFor = (routesDir: string, filePath: string): string =>
  path
    .relative(routesDir, filePath)
    .split(path.sep)
    .join('/')
    .replace(/\.[^/.]+$/, '');

export const routesManifestPlugin = (options: RoutesManifestPluginOptions): Plugin => {
  const routeFilesSet = new Set(options.routeFiles);

  return {
    name: 'vex:routes-manifest',
    apply: 'build',
    async generateBundle(_outputOptions, bundle) {
      const manifest: Record<string, string> = {};
      const compiledModuleIds = new Set<string>();

      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const moduleId = chunk.facadeModuleId;
        if (!moduleId || !routeFilesSet.has(moduleId)) continue;

        compiledModuleIds.add(moduleId);
        manifest[routeKeyFor(options.routesDir, moduleId)] = fileName;
      }

      // Static .html routes aren't compiled to JS — copy their raw content
      // into the output and record where it landed.
      for (const filePath of options.routeFiles) {
        if (!filePath.endsWith('.html') || compiledModuleIds.has(filePath)) continue;

        const key = routeKeyFor(options.routesDir, filePath);
        const fileName = `static/${key.replace(/\//g, '-')}.html`;
        this.emitFile({ type: 'asset', fileName, source: await fs.readFile(filePath) });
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

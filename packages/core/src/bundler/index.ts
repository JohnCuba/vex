import fs from 'node:fs/promises';
import path from 'node:path';
import { type ConfigEnv, type UserConfig } from 'vite';
import type { ResolvedAppConfig } from '@src/config';
import { buildClientViteConfig } from './client';
import { buildServerViteConfig } from './server';

export const buildDefaultViteConfig = async (
  env: ConfigEnv,
  appConfig: ResolvedAppConfig,
): Promise<UserConfig> => {
  const routeFiles = (
    await fs.readdir(appConfig.paths.routes, { recursive: true, withFileTypes: true })
  )
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

  return env.isSsrBuild ?
    buildServerViteConfig(appConfig, routeFiles) :
    buildClientViteConfig(appConfig, routeFiles);
}

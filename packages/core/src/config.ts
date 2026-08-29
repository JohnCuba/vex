import path from 'node:path';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import { mergeDeepRight } from 'ramda';
import { mergeConfig, type ConfigEnv, type UserConfigExport, type UserConfig } from 'vite';
import type { DeepRequired } from 'utility-types';
import { type } from 'arktype';
import type { ConfigModule, VexConfigEnv } from './types';
import type * as Logger from './logger';
import { buildDefaultViteConfig } from './bundler';

export type AppConfig = {
  port?: number;
  host?: string;
  logLevel?: Logger.Level;
  vite?: UserConfigExport;
  paths?: {
    routes?: string;
    entryServer?: string;
    entryClient?: string;
    template?: string;
  };
};

export type ResolvedAppConfig = {
  vite: UserConfig;
  logLevel: Logger.Level;
  manifests: {
    ssr?: Record<string, string[]>;
  };
} & DeepRequired<Omit<AppConfig, 'vite' | 'logLevel'>>;

export type AppConfigOverrides = Pick<AppConfig, 'port' | 'host' | 'logLevel'> & {
  configPath?: string;
};

const VexConfigFileSchema = type({
  'port?': 'number',
  'host?': 'string',
  'logLevel?': "'fatal'|'error'|'warn'|'info'|'debug'|'trace'|'silent'",
  'vite?': 'unknown',
  'paths?': {
    'routes?': 'string',
    'entryServer?': 'string',
    'entryClient?': 'string',
    'template?': 'string',
  },
});

const DEFAULT_APP_CONFIG: ResolvedAppConfig = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '127.0.0.1',
  logLevel: (process.env.LOG_LEVEL as Logger.Level) || 'debug',
  vite: {},
  paths: {
    routes: 'routes',
    entryServer: 'entryPoints/server',
    entryClient: 'entryPoints/client',
    template: 'index.html',
  },
  manifests: {},
};

const resolveVexConfig = async (configPath?: string) => {
  const isExplicit = Boolean(configPath);
  const resolvedPath = path.isAbsolute(configPath ?? '')
    ? (configPath as string)
    : path.join(process.cwd(), configPath || 'vex.config.ts');

  if (!existsSync(resolvedPath)) {
    if (isExplicit) {
      throw new Error(`Vex config file not found: ${resolvedPath}`);
    }
    return DEFAULT_APP_CONFIG;
  }

  const fileConfig = ((await import(resolvedPath)) as ConfigModule<AppConfig>).default;
  const validated = VexConfigFileSchema(fileConfig);
  if (validated instanceof type.errors) {
    throw new Error(`Invalid vex.config.ts:\n${validated.summary}`);
  }

  return mergeDeepRight(DEFAULT_APP_CONFIG, fileConfig) as ResolvedAppConfig;
};

const objectizeViteConfig = async (
  configEnv: ConfigEnv,
  viteConfig: UserConfigExport,
): Promise<UserConfig> => {
  if (typeof viteConfig === 'function') return viteConfig(configEnv);
  return viteConfig;
};

const resolveViteConfig = async (
  configEnv: ConfigEnv,
  appConfig: ResolvedAppConfig,
): Promise<UserConfig> => {
  const defaultViteConfig = await buildDefaultViteConfig(configEnv, appConfig);
  const userViteConfig = await objectizeViteConfig(configEnv, appConfig.vite);
  return mergeConfig(defaultViteConfig, userViteConfig);
};

const resolvePaths = (
  env: VexConfigEnv,
  paths: NonNullable<ResolvedAppConfig['paths']>,
): ResolvedAppConfig['paths'] => {
  const isDev = env.mode === 'development' || env.command === 'build';
  const base = isDev ? path.join(process.cwd(), 'src') : path.join(process.cwd(), 'dist', 'server');
  const templatePath = isDev
    ? path.join(process.cwd(), paths.template)
    : path.join(process.cwd(), 'dist', 'client', paths.template);

  return {
    routes: path.join(base, paths.routes),
    entryServer: path.join(base, paths.entryServer + (isDev ? '.ts' : '.js')),
    entryClient: path.join(base, paths.entryClient + (isDev ? '.ts' : '.js')),
    template: templatePath,
  };
};

const resolveManifests = async (): Promise<ResolvedAppConfig['manifests']> => {
  const ssrManifestPath = path.join(process.cwd(), 'dist', 'client', '.vite', 'ssr-manifest.json');
  let ssrManifest;
  if (existsSync(ssrManifestPath)) {
    const ssrManifestModule = await fs.readFile(ssrManifestPath, 'utf-8');
    ssrManifest = JSON.parse(ssrManifestModule) as Record<string, string[]>;
  }

  return {
    ssr: ssrManifest,
  };
};

export const resolveAppConfig = async (
  env: VexConfigEnv,
  overrides: AppConfigOverrides = {},
): Promise<ResolvedAppConfig> => {
  const config = await resolveVexConfig(overrides.configPath);

  if (overrides.port !== undefined) config.port = overrides.port;
  if (overrides.host !== undefined) config.host = overrides.host;
  if (overrides.logLevel !== undefined) config.logLevel = overrides.logLevel;

  config.paths = resolvePaths(env, config.paths);
  config.manifests = await resolveManifests();
  config.vite = await resolveViteConfig(env, config);

  return config;
};

import { isRunnableDevEnvironment, type ViteDevServer } from 'vite';

export const loadModule = async <T = Record<string, unknown>>(
  filePath: string,
  viteDevServer?: ViteDevServer,
): Promise<T> => {
  if (viteDevServer) {
    if (!isRunnableDevEnvironment(viteDevServer.environments.ssr)) {
      throw new Error('[vex] ssr environment is not runnable');
    }
    return viteDevServer.environments.ssr.runner.import(filePath) as Promise<T>;
  }
  return import(filePath) as Promise<T>;
};

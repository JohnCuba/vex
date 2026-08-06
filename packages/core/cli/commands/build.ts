import type { CommandModule } from 'yargs';
import { build } from 'vite';
import type { VexConfigEnv } from '@src/types';
import { resolveAppConfig } from '@src/config';

type BuildArgv = { config?: string };

export const buildCommandModule: CommandModule<object, BuildArgv> = {
  command: 'build',
  describe: 'build project for production',
  builder: (yargs) =>
    yargs.option('config', {
      alias: 'c',
      type: 'string',
      describe: 'path to vex config file',
    }),
  handler: async (argv) => {
    const env: VexConfigEnv = { command: 'build', mode: 'production' };
    const appConfigClient = await resolveAppConfig(
      {
        ...env,
        isSsrBuild: false,
      },
      { configPath: argv.config },
    );
    const appConfigServer = await resolveAppConfig(
      {
        ...env,
        isSsrBuild: true,
      },
      { configPath: argv.config },
    );

    await build(appConfigClient.vite);
    await build(appConfigServer.vite);
  },
};

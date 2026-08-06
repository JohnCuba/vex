import type { CommandModule } from 'yargs';
import * as App from '@src/app';
import { resolveAppConfig } from '@src/config';
import type { VexConfigEnv } from '@src/types';
import { withServeOptions, toAppConfigOverrides, type ServeArgv } from '../options';

export const devCommandModule: CommandModule<object, ServeArgv> = {
  command: 'dev',
  describe: 'run project in development mode',
  builder: withServeOptions,
  handler: async (argv) => {
    const env: VexConfigEnv = { command: 'serve', mode: 'development' };
    const appConfig = await resolveAppConfig(env, toAppConfigOverrides(argv));

    await App.init(env, appConfig);
  },
};

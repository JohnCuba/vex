import type { CommandModule } from 'yargs';
import type { VexConfigEnv } from '@src/types';
import * as App from '@src/app';
import { resolveAppConfig } from '@src/config';
import { withServeOptions, toAppConfigOverrides, type ServeArgv } from '../options';

export const startCommandModule: CommandModule<object, ServeArgv> = {
  command: 'start',
  describe: 'start builded project in production',
  builder: withServeOptions,
  handler: async (argv) => {
    const env: VexConfigEnv = { command: 'serve', mode: 'production' };
    const appConfig = await resolveAppConfig(env, toAppConfigOverrides(argv));

    await App.init(env, appConfig);
  },
};

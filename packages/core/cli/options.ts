import type { Argv } from 'yargs';
import type { AppConfigOverrides } from '@src/config';

export type ServeArgv = {
  port?: number;
  host?: string;
  config?: string;
  logLevel?: AppConfigOverrides['logLevel'];
};

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export const withServeOptions = (yargs: Argv): Argv<ServeArgv> =>
  yargs
    .option('port', { alias: 'p', type: 'number', describe: 'port to listen on' })
    .option('host', { type: 'string', describe: 'host/interface to bind to' })
    .option('config', { alias: 'c', type: 'string', describe: 'path to vex config file' })
    .option('log-level', {
      type: 'string',
      choices: LOG_LEVELS,
      describe: 'logger level',
    }) as unknown as Argv<ServeArgv>;

export const toAppConfigOverrides = (argv: ServeArgv): AppConfigOverrides => ({
  port: argv.port,
  host: argv.host,
  logLevel: argv.logLevel,
  configPath: argv.config,
});

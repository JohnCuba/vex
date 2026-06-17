import { CoreServer } from "./core.server";
import * as Container from '@src/container';

export class Server extends CoreServer {
  static create = async () => {
    const env = Container.inject('env');
    if (env.mode === 'development') {
      return (await import('./dev.server')).DevServer.create()
    }

    return (await import('./prod.server')).ProdServer.create()
  }
}

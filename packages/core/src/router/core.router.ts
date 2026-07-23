import type { RouteRegistry } from './registry';

export type Route = {
  filePath: string;
  pathname: string;
  routeKey: string;
  paramNames: string[];
  catchAllParam?: string;
};

export class CoreRouter {
  protected _registry: RouteRegistry;
  get registry() {
    return this._registry;
  }

  protected listeners = new Set<() => void | Promise<void>>();

  protected constructor(registry: RouteRegistry) {
    this._registry = registry;
  }

  onChange(cb: () => void | Promise<void>) {
    this.listeners.add(cb);
  }

  getRoutes(): Route[] {
    const routes: Route[] = [];
    for (const route of this._registry.static.values()) {
      routes.push({
        filePath: route.filePath,
        pathname: route.pathname,
        routeKey: route.routeKey,
        paramNames: [],
      });
    }
    for (const route of this._registry.dynamic) {
      routes.push({
        filePath: route.filePath,
        pathname: route.pathname,
        routeKey: route.routeKey,
        paramNames: route.paramNames,
        catchAllParam: route.catchAllParam,
      });
    }
    return routes;
  }
}

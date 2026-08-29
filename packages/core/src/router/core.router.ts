import { findRoute } from 'rou3';
import type { RouteData, RouteRegistry } from './registry';

export type RouteMatch = RouteData & { params: Record<string, string> };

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

  match(pathname: string): RouteMatch | undefined {
    const matched = findRoute(this._registry.router, '', pathname);
    if (!matched) return undefined;
    return { ...matched.data, params: matched.params ?? {} };
  }

  getRoutes(): RouteData[] {
    return this._registry.routes;
  }

  getErrorRoute(pathname: string, status: number): RouteData | undefined {
    return findRoute(this._registry.errors, String(status), pathname)?.data;
  }
}

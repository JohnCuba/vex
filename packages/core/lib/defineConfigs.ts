import type { RouteController, RouteParams, ServerAppRenderer } from '@src/types';
import type { AppConfig } from '@src/config';

export const defineAPIRoute = <Params extends RouteParams = RouteParams>(
  handlers: RouteController<Params>,
) => ({
  handlers,
});

export const defineServerEntryPoint = <THandlerModule>(
  renderer: ServerAppRenderer<THandlerModule>,
) => renderer;

type ClientAppRenderer<THandlerModule> = (module: THandlerModule) => Promise<void>;
export const defineClientEntryPoint = async <THandlerModule>(
  renderer: ClientAppRenderer<THandlerModule>,
) => {
  const routeEl = document.getElementById('__VEX_ROUTE__');
  if (!routeEl?.textContent) throw new Error('[vex] route element not found');
  const routeKey = JSON.parse(routeEl.textContent) as string;

  const { routes } = await import('virtual:vex-routes');
  const loader = routes[routeKey];
  if (!loader) throw new Error(`[vex] route not found: ${routeKey}`);

  const module = (await loader()) as { default: THandlerModule };
  renderer(module.default);
};

export const defineApp = (appConfig: AppConfig) => appConfig;

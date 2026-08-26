import fs from 'node:fs/promises';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ViteDevServer } from 'vite';
import { transformHtmlTemplate, type SSRHeadPayload, type Unhead } from 'unhead/server';
import type { ServerAppRenderer, ConfigModule } from '@src/types';
import type { RouteHandler } from './interface';
import * as Container from '@src/container';
import { loadModule } from '@src/loader';
import { AppTemplate } from '../templates/app.template';

export class FrameworkHandler implements RouteHandler {
  private entryServer?: ServerAppRenderer<unknown>;
  private stylesCache = new Map<string, string>();

  private cachedTemplate: AppTemplate | null = null;
  private loadingPromise: Promise<void> | null = null;

  constructor(private viteDevServer?: ViteDevServer) {}

  private getStyles = async (modules: Set<string> | undefined): Promise<string> => {
    const appConfig = Container.inject('appConfig');
    if (!modules?.size || !appConfig.manifests.ssr) return '';

    const allFiles = Array.from(modules).flatMap(id => appConfig.manifests.ssr?.[id] || []);

    const hrefs = new Set<string>();
    for (const file of allFiles) {
      if (file.endsWith('.css')) hrefs.add(file);
    }

    return Array.from(hrefs, (href) => `<link rel="stylesheet" href="${href}">`).join('');
  };

  private getTemplate = async (): Promise<AppTemplate> => {
    const env = Container.inject('env');

    if (!this.cachedTemplate || env.mode === 'development') {
      this.loadingPromise ??= (async () => {
        const appConfig = Container.inject('appConfig');
        const source = await fs.readFile(appConfig.paths.template, 'utf-8');
        this.cachedTemplate = new AppTemplate(source);
      })().finally(() => {
        this.loadingPromise = null;
      });

      await this.loadingPromise;
    }

    return this.cachedTemplate!.clone();
  };

  private getEntryServer = async () => {
    const env = Container.inject('env');
    if (!this.entryServer || env.mode === 'development') {
      const appConfig = Container.inject('appConfig');

      const module = await loadModule<ConfigModule<ServerAppRenderer<unknown>>>(
        appConfig.paths.entryServer,
        this.viteDevServer,
      );

      if (typeof module.default !== 'function') {
        throw new Error(
          `Entry server module at "${appConfig.paths.entryServer}" must have a default export ` +
            `that is a function (defineServerEntryPoint(...)), got: ${typeof module.default}`,
        );
      }

      this.entryServer = module.default;
    }
    return this.entryServer;
  };

  handleRequest = async (
    handlerModule: unknown,
    routeKey: string,
    req: FastifyRequest,
    rep: FastifyReply,
  ): Promise<void> => {
    const template = await this.getTemplate();
    const entryServer = await this.getEntryServer();

    if (this.viteDevServer) {
      template.value = await this.viteDevServer.transformIndexHtml(req.url, template.value);
    }

    const { appHtml, stateHtml, ctx, head } = await entryServer(
      handlerModule as Parameters<ServerAppRenderer<unknown>>[0],
      req,
      rep,
    );

    if (head) {
      template.value = await transformHtmlTemplate(
        head as Unhead<any, SSRHeadPayload>,
        template.value,
      );
    }

    template.app = appHtml;

    if (!this.viteDevServer) {
      if (!this.stylesCache.has(routeKey)) {
        this.stylesCache.set(routeKey, await this.getStyles(ctx?.modules))
      }

      template.styles = this.stylesCache.get(routeKey) as string;
    }

    if (stateHtml) {
      template.state = `<script type="application/json" id="__VEX_STATE__">${stateHtml.replace(/</g, '\\u003c')}</script>`;
    }

    template.routes = `<script type="application/json" id="__VEX_ROUTE__">${JSON.stringify(routeKey).replace(/</g, '\\u003c')}</script>`;

    rep.header('Content-Type', 'text/html').send(template.render());
  };
}

import path from 'node:path';
import { readdir } from 'node:fs/promises';

export type StaticRoute = {
  filePath: string;
  pathname: string;
  routeKey: string;
};

export type DynamicRoute = {
  filePath: string;
  paramNames: string[];
  specificity: number;
  pathname: string;
  routeKey: string;
  catchAllParam?: string;
};

export type RouteRegistry = {
  static: Map<string, StaticRoute>;
  dynamic: DynamicRoute[];
};

const CATCH_ALL = /^\[\.\.\.(.+)\]$/;
const DYNAMIC = /^\[(.+)\]$/;

const fileToSegments = (routesDir: string, filePath: string): string[] => {
  const relative = path.relative(routesDir, filePath);
  const parts = relative.replace(/\.[^/.]+$/, '').split(path.sep);
  if (parts[parts.length - 1] === 'index') parts.pop();
  return parts.filter(Boolean);
};

const buildDynamicRoute = (
  filePath: string,
  segments: string[],
  routeKey: string,
): DynamicRoute => {
  let specificity = 0;
  let catchAllParam: string | undefined;
  const paramNames: string[] = [];

  segments.map((segment) => {
    const catchAll = segment.match(CATCH_ALL);
    if (catchAll?.[1]) {
      paramNames.push(catchAll[1]);
      catchAllParam = catchAll[1];
      return '(.+)';
    }
    const dynamic = segment.match(DYNAMIC);
    if (dynamic?.[1]) {
      paramNames.push(dynamic[1]);
      return '([^/]+)';
    }
    specificity++;
    return segment;
  });

  return {
    filePath,
    paramNames,
    specificity,
    pathname: `/${segments.join('/')}`,
    routeKey,
    catchAllParam,
  };
};

type RawEntry = { filePath: string; segments: string[]; routeKey: string };

const finalizeRegistry = (entries: RawEntry[]): RouteRegistry => {
  const staticRoutes = new Map<string, StaticRoute>();
  const dynamicRoutes: DynamicRoute[] = [];

  for (const { filePath, segments, routeKey } of entries) {
    const pathname = segments.length === 0 ? '/' : `/${segments.join('/')}`;
    const hasDynamic = segments.some((s) => CATCH_ALL.test(s) || DYNAMIC.test(s));

    if (hasDynamic) {
      dynamicRoutes.push(buildDynamicRoute(filePath, segments, routeKey));
    } else {
      staticRoutes.set(pathname, { filePath, pathname, routeKey });
    }
  }

  // More static segments = matched first
  dynamicRoutes.sort((a, b) => b.specificity - a.specificity);

  return { static: staticRoutes, dynamic: dynamicRoutes };
};

export const buildRegistry = async (routesDir: string): Promise<RouteRegistry> => {
  const routesDirName = path.basename(routesDir);
  const fsEntries = await readdir(routesDir, { recursive: true, withFileTypes: true });

  const entries: RawEntry[] = fsEntries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => {
      const filePath = path.join(entry.parentPath, entry.name);
      const relative = path.relative(routesDir, filePath).split(path.sep).join('/');
      const stripped = relative.replace(/\.[^/.]+$/, '');
      return {
        filePath,
        segments: fileToSegments(routesDir, filePath),
        routeKey: `${routesDirName}/${stripped}`,
      };
    });

  return finalizeRegistry(entries);
};

export const buildRegistryFromManifest = (
  manifest: Record<string, string>,
  distDir: string,
  routesDirName: string,
): RouteRegistry => {
  const entries: RawEntry[] = Object.entries(manifest).map(([key, distRel]) => {
    const parts = key.split('/');
    if (parts[parts.length - 1] === 'index') parts.pop();
    const segments = parts.filter(Boolean);
    return {
      filePath: path.join(distDir, distRel),
      segments,
      routeKey: `${routesDirName}/${key}`,
    };
  });

  return finalizeRegistry(entries);
};

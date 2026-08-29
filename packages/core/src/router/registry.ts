import path from 'node:path';
import { readdir } from 'node:fs/promises';
import { createRouter, addRoute, type RouterContext } from 'rou3';

export type RouteData = {
  filePath: string;
  routeKey: string;
};

export type RouteRegistry = {
  router: RouterContext<RouteData>;
  routes: RouteData[];
  // A second, separate rou3 router keyed by status ("404"/"500") instead of
  // HTTP method. Registering each _NNN page as a wildcard under its directory
  // (/blog/** for blog/_404) makes rou3's own wildcard-specificity ordering do
  // the "nearest declared error page up the directory tree" walk for us —
  // deeper wildcards win over shallower ones along a matched path.
  errors: RouterContext<RouteData>;
};

const CATCH_ALL = /^\[\.\.\.(.+)\]$/;
const DYNAMIC = /^\[(.+)\]$/;
const ERROR_FILE = /^_(\d{3})$/;

// Glob equivalent of ERROR_FILE, for view-layer routers (e.g. vue-router) that
// scan the routes directory themselves and need to ignore vex's error pages.
export const ERROR_PAGE_GLOB = '**/_*';

const fileToSegments = (routesDir: string, filePath: string): string[] => {
  const relative = path.relative(routesDir, filePath);
  const parts = relative.replace(/\.[^/.]+$/, '').split(path.sep);
  if (parts[parts.length - 1] === 'index') parts.pop();
  return parts.filter(Boolean);
};

// Converts vex's [param]/[...param] file-naming convention into rou3 patterns
// (:param / **:param), which rou3 then stores and ranks by specificity itself.
const segmentsToPattern = (segments: string[]): string => {
  if (segments.length === 0) return '/';
  return `/${segments
    .map((segment) => {
      const catchAll = segment.match(CATCH_ALL);
      if (catchAll?.[1]) return `**:${catchAll[1]}`;
      const dynamic = segment.match(DYNAMIC);
      if (dynamic?.[1]) return `:${dynamic[1]}`;
      return segment;
    })
    .join('/')}`;
};

// Ancestor-directory wildcard pattern for an _NNN page, e.g. ['blog'] -> '/blog/**'.
const dirSegmentsToWildcard = (dirSegments: string[]): string =>
  dirSegments.length ? `/${dirSegments.join('/')}/**` : '/**';

type RawEntry = { filePath: string; segments: string[]; routeKey: string };

const finalizeRegistry = (entries: RawEntry[]): RouteRegistry => {
  const router = createRouter<RouteData>();
  const routes: RouteData[] = [];
  const errors = createRouter<RouteData>();

  for (const { filePath, segments, routeKey } of entries) {
    const errorMatch = segments[segments.length - 1]?.match(ERROR_FILE);
    if (errorMatch) {
      const status = errorMatch[1];
      const dirSegments = segments.slice(0, -1);
      addRoute(errors, status, dirSegmentsToWildcard(dirSegments), { filePath, routeKey });
      continue;
    }

    const data: RouteData = { filePath, routeKey };
    // Method is always the neutral '' bucket — rou3 only answers "does a file
    // exist at this path"; method validity is decided downstream by ApiHandler
    // once the module is loaded (see controller/handlers/api.handler.ts).
    addRoute(router, '', segmentsToPattern(segments), data);
    routes.push(data);
  }

  return { router, routes, errors };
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

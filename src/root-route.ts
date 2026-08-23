export type RootRoute = 'world' | 'works' | 'creator';

export function resolveRootRoute(pathname: string): RootRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/creator') return 'creator';
  if (normalized === '/works') return 'works';
  return 'world';
}

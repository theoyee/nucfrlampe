export function normalizePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

export function isActiveNavPath(currentPath: string, href: string): boolean {
  if (href.startsWith("/#")) return false;
  const current = normalizePath(currentPath);
  const target = normalizePath(href);
  if (target === "/") return current === "/";
  return current.startsWith(target);
}

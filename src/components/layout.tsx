import { useMemo, type MouseEvent } from "react";
import { Toaster } from "sonner";
import { Outlet, useLocation, useNavigate } from "react-router";
import { ChevronRight } from "lucide-react";
import { NAV_ITEMS, type NavItem } from "@/lib/constants";
import UpdateNotification from "./update-notification";
import { Breadcrumb } from "./ui/breadcrumb";

function flattenNavItems(items: NavItem[]): NavItem[] {
  const out: NavItem[] = [];
  for (const item of items) {
    out.push(item);
    if (item.children?.length) out.push(...flattenNavItems(item.children));
  }
  return out;
}

function toTitleCaseFromSegment(segment: string) {
  const decoded = decodeURIComponent(segment);
  return decoded
    .split(/[-_\s]+/g)
    .filter(Boolean)
    .map((word) => word.slice(0, 1).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navIndex = useMemo(() => {
    const map = new Map<string, NavItem>();
    for (const item of flattenNavItems(NAV_ITEMS)) {
      map.set(item.href, item);
    }
    return map;
  }, []);

  const breadcrumbItems = useMemo(() => {
    const normalized = pathname.replace(/\/+$/, "") || "/";
    if (normalized === "/") {
      const home = navIndex.get("/");
      return [{ href: "/", title: home?.title ?? "Home" }];
    }

    const segments = normalized.split("/").filter(Boolean);
    const hrefs = [
      "/",
      ...segments.map((_, index) => `/${segments.slice(0, index + 1).join("/")}`),
    ];

    return hrefs.map((href) => {
      const navItem = navIndex.get(href);
      if (navItem) return { href, title: navItem.title };

      const parts = href.split("/").filter(Boolean);
      const segment = parts.length ? parts[parts.length - 1] : "";
      return { href, title: toTitleCaseFromSegment(segment) };
    });
  }, [pathname, navIndex]);

  const breadcrumbData = useMemo(
    () => breadcrumbItems.map((item) => ({ href: item.href, label: item.title })),
    [breadcrumbItems],
  );

  const handleBreadcrumbClick = (event: MouseEvent<HTMLElement>) => {
    const anchor = (event.target as HTMLElement).closest("a[href]");
    const href = anchor?.getAttribute("href");
    if (!href || !href.startsWith("/")) return;
    event.preventDefault();
    void navigate(href);
  };

  return (
      <div className="relative grid grid-rows-[1fr_auto] md:grid-rows-[auto_1fr] h-dvh min-h-dvh min-w-0">
        <header className="hidden md:flex bg-[rgba(10,10,10,0.85)] text-white backdrop-blur-md row-start-1 w-full min-w-0 items-center gap-2 border-b px-4 py-2">
          <Breadcrumb
            items={breadcrumbData}
            separator={<ChevronRight className="size-3.5" />}
            onClick={handleBreadcrumbClick}
          />
        </header>
        <main className="md:row-start-2 row-start-1 min-h-0 min-w-0 overflow-y-auto px-2 md:px-4 md:flex place-self-stretch justify-self-stretch py-3 pb-[env(safe-area-inset-bottom)]">
          <Outlet />
        </main>
        <Toaster />
        <footer className="md:hidden row-start-2 max-w-vw flex flex-nowrap overflow-hidden w-full min-w-0 items-center gap-2 border-t bg-card px-4 py-2">
          <Breadcrumb
            items={breadcrumbData}
            separator={<ChevronRight className="size-3.5" />}
            onClick={handleBreadcrumbClick}
            className="min-w-0 [&_ol]:flex-nowrap text-white [&_ol]:max-w-full [&_a]:truncate [&_span]:truncate"
          />
        </footer>
        <span className="pointer-events-none absolute bottom-1 right-2 select-none text-[10px] text-muted-foreground/70">
          v 8.1.0
        </span>
        <UpdateNotification />
      </div>
  );
}

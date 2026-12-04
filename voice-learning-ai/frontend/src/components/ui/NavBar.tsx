"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, Code2, Sparkles, History, Database, Settings, Compass,
  Ellipsis, X, type LucideIcon,
} from "lucide-react";
import { WisdomModal } from "./WisdomModal";

const destinations = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/practice", label: "DSA Arena", shortLabel: "Practice", icon: Code2 },
  { href: "/careerverse", label: "CareerVerse", shortLabel: "City", icon: Compass },
  { href: "/sessions", label: "Sessions", icon: History },
  { href: "/generate", label: "Question Lab", icon: Sparkles },
  { href: "/database", label: "Question Bank", icon: Database },
  { href: "/settings", label: "Settings", icon: Settings },
] satisfies { href: string; label: string; shortLabel?: string; icon: LucideIcon }[];

function isCurrent(path: string, href: string) {
  if (path.startsWith("/dashboard/session/")) return href === "/sessions";
  return path === href || path.startsWith(href + "/");
}

function NavDestination({ item, path, compact, onClick }: {
  item: (typeof destinations)[number];
  path: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link href={item.href} onClick={onClick} aria-current={isCurrent(path, item.href) ? "page" : undefined}>
      <item.icon size={compact ? 20 : 16} aria-hidden="true" />
      {compact ? (item.shortLabel ?? item.label) : item.label}
    </Link>
  );
}

export function NavBar() {
  const pathname = usePathname();
  const [wisdomOpen, setWisdomOpen] = useState(false);
  const more = useRef<HTMLDialogElement>(null);

  useEffect(() => { more.current?.close(); }, [pathname]);

  if (pathname.startsWith("/interview")) return null;

  return (
    <>
      <nav className="app-nav" aria-label="NextLevel">
        <div className="app-toolbar">
          <Link href="/dashboard" className="app-wordmark">
            <span className="app-mark" aria-hidden="true">N</span>
            NextLevel
          </Link>
          <div className="app-desktop-links">
            {destinations.map((item) => <NavDestination key={item.href} item={item} path={pathname} />)}
          </div>
          <button type="button" className="app-reflection-button" onClick={() => setWisdomOpen(true)}>
            <Sparkles size={16} aria-hidden="true" />
            <span>Reflection</span>
          </button>
        </div>

        <div className="app-tabbar">
          {destinations.slice(0, 4).map((item) => <NavDestination key={item.href} item={item} path={pathname} compact />)}
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls="app-more"
            data-current={destinations.slice(4).some((item) => isCurrent(pathname, item.href))}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              more.current?.showModal();
            }}
          >
            <Ellipsis size={20} aria-hidden="true" /> More
          </button>
        </div>

        <dialog
          ref={more}
          id="app-more"
          className="app-nav-sheet"
          aria-labelledby="more-title"
          onClick={(event) => { if (event.target === event.currentTarget) more.current?.close(); }}
        >
          <div className="app-nav-sheet-content">
            <div className="flex items-center justify-between gap-3">
              <h2 id="more-title" className="text-xl font-semibold">More</h2>
              <button type="button" className="app-reflection-button" onClick={() => more.current?.close()} aria-label="Close menu">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="app-sheet-links">
              {destinations.slice(4).map((item) => (
                <NavDestination key={item.href} item={item} path={pathname} onClick={() => more.current?.close()} />
              ))}
              <button type="button" onClick={() => { more.current?.close(); setWisdomOpen(true); }}>
                <Sparkles size={16} aria-hidden="true" /> Reflection
              </button>
            </div>
          </div>
        </dialog>
      </nav>
      <WisdomModal isOpen={wisdomOpen} onClose={() => setWisdomOpen(false)} />
    </>
  );
}

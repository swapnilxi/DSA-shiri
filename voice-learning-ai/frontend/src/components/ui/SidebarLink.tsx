"use client";

import React from "react";
import Link from "next/link";

export interface SidebarLinkProps {
  href: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  active?: boolean;
  badge?: string | number;
  className?: string;
}

export function SidebarLink({
  href,
  label,
  description,
  icon,
  active = false,
  badge,
  className,
}: SidebarLinkProps) {
  return (
    <Link
      href={href}
      className={[
        "inline-flex flex-col gap-0.5 rounded-lg px-3 py-2 text-sm transition-colors",
        active
          ? "text-accent bg-accent/10 ring-1 ring-accent/20"
          : "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="flex items-center gap-2.5">
        {icon && (
          <span
            className={[
              "size-4 shrink-0",
              active ? "text-accent" : "text-text-muted",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {icon}
          </span>
        )}
        <span className="font-medium">{label}</span>
        {badge !== undefined && (
          <span
            className={[
              "ml-auto rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-text-muted",
              active && "text-accent bg-accent/10",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {badge}
          </span>
        )}
      </span>
      {description && (
        <span className="text-xs text-text-muted pl-6.5">{description}</span>
      )}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { isNavItemActive, navHref, type NavItem } from "@/lib/navigation";

export function NavMain({
  groups,
  projectId,
  badges,
}: {
  groups: { label: string; items: NavItem[] }[];
  projectId?: string | null;
  badges?: Record<string, number>;
}) {
  const pathname = usePathname();

  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.label} className="py-1.5">
          {group.label !== "Main" ? (
            <SidebarGroupLabel className="mb-1 h-7 px-3 text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">
              {group.label}
            </SidebarGroupLabel>
          ) : null}
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const count = badges?.[item.id] ?? 0;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={isNavItemActive(item, pathname, projectId)}
                      tooltip={item.label}
                      className="px-3 text-[13.5px]"
                    >
                      <Link href={navHref(item, projectId)}>
                        <Icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {count > 0 ? (
                      <SidebarMenuBadge className="nav-count">
                        {count > 99 ? "99+" : count}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}

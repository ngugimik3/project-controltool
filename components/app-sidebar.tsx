"use client";

import Image from "next/image";
import Link from "next/link";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import type { SessionUser } from "@/lib/auth";
import { navGroups } from "@/lib/navigation";
import type { Role } from "@/lib/roles";

export function AppSidebar({ user }: { user: SessionUser }) {
  const groups = [
    ...navGroups("global", user.role as Role),
    ...navGroups("admin", user.role as Role),
  ];

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-3 pt-3 pb-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              tooltip="Project Control"
              className="h-12 rounded-xl px-2 hover:bg-white/10 data-active:bg-transparent data-active:text-sidebar-foreground data-active:shadow-none"
            >
              <Link href="/dashboard">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white p-1.5 shadow-sm">
                  <Image
                    src="/images/ds-badge.png"
                    alt="Davis & Shirtliff"
                    width={28}
                    height={18}
                    priority
                  />
                </span>
                <span className="grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-[15px] font-semibold tracking-tight text-white">
                    Project Control
                  </span>
                  <span className="truncate text-[11.5px] text-white/70">
                    Davis &amp; Shirtliff
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator className="mx-3 bg-white/10" />

      <SidebarContent className="px-2 pt-1">
        <NavMain groups={groups} projectId={null} />
      </SidebarContent>

      <SidebarSeparator className="mx-3 bg-white/10" />

      <SidebarFooter className="px-2 pb-3">
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}

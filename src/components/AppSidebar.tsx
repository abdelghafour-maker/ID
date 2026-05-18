
"use client"

import { 
  LayoutDashboard, 
  Car
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/ui/sidebar"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { InstallButton } from "@/components/InstallButton"

export function AppSidebar() {
  const pathname = usePathname()

  // Note: in RTL layout, side="right" actually places the sidebar on the left side of the viewport.
  return (
    <Sidebar side="right" collapsible="icon" className="border-l border-sidebar-border shadow-lg">
      <SidebarHeader className="p-4 flex flex-row items-center gap-2">
        <div className="bg-accent rounded-lg p-2 flex items-center justify-center">
          <Car className="h-6 w-6 text-sidebar-primary-foreground" />
        </div>
        <span className="font-bold text-xl tracking-tight text-white group-data-[collapsible=icon]:hidden">
          TechReport <span className="text-accent">Forge</span>
        </span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  isActive={pathname === "/"}
                  tooltip="إختر نوع الفحص الفني"
                  className="hover:bg-sidebar-accent/50 transition-colors h-12"
                >
                  <Link href="/">
                    <LayoutDashboard className="h-5 w-5" />
                    <span className="font-black text-sm">إختر نوع الفحص الفني</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              {/* App Installation Option */}
              <InstallButton />
              
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 text-xs text-white/50 border-t border-sidebar-border group-data-[collapsible=icon]:hidden">
        <p dir="ltr">&copy; 2024 TechReport Forge</p>
      </SidebarFooter>
    </Sidebar>
  )
}

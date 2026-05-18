"use client"

import { 
  ClipboardCheck, 
  FileText, 
  History, 
  LayoutDashboard, 
  PlusCircle, 
  Settings,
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
  SidebarGroupLabel,
  SidebarGroupContent,
} from "@/components/ui/sidebar"
import Link from "next/link"
import { usePathname } from "next/navigation"

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'New Inspection', href: '/new-inspection', icon: PlusCircle },
  { name: 'Reports Repository', href: '/history', icon: History },
]

const settings = [
  { name: 'Norms & Standards', href: '/standards', icon: ClipboardCheck },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border shadow-lg">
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
          <SidebarGroupLabel className="text-sidebar-foreground/60 px-4 uppercase text-[10px] font-bold tracking-widest group-data-[collapsible=icon]:hidden">
            Main Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={pathname === item.href}
                    tooltip={item.name}
                    className="hover:bg-sidebar-accent/50 transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60 px-4 uppercase text-[10px] font-bold tracking-widest group-data-[collapsible=icon]:hidden">
            Configuration
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settings.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={pathname === item.href}
                    tooltip={item.name}
                    className="hover:bg-sidebar-accent/50 transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 text-xs text-white/50 border-t border-sidebar-border group-data-[collapsible=icon]:hidden">
        <p>&copy; 2024 TechReport Forge</p>
      </SidebarFooter>
    </Sidebar>
  )
}
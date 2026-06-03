
"use client"

import { 
  LayoutDashboard, 
  Car,
  ChevronDown,
  FileText,
  ClipboardCheck,
  ShieldAlert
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
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { InstallButton } from "@/components/InstallButton"

export function AppSidebar() {
  const pathname = usePathname()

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
              
              {/* Collapsible Dropdown for Inspection Types */}
              <Collapsible defaultOpen className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton 
                      tooltip="إختر نوع الفحص الفني"
                      className="hover:bg-sidebar-accent/50 transition-colors h-12"
                    >
                      <LayoutDashboard className="h-5 w-5" />
                      <span className="font-black text-sm">إختر نوع الفحص الفني</span>
                      <ChevronDown className="mr-auto h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub className="border-r-accent/20 border-l-0 pr-4">
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={pathname.includes("protocol=PL")}>
                          <Link href="/new-inspection?protocol=PL" className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="font-bold">بروتوكول PL</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={pathname.includes("protocol=VL1")}>
                          <Link href="/new-inspection?protocol=VL1" className="flex items-center gap-2">
                            <ClipboardCheck className="h-4 w-4 text-accent" />
                            <span className="font-bold">بروتوكول VL1</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={pathname.includes("protocol=VL2")}>
                          <Link href="/new-inspection?protocol=VL2" className="flex items-center gap-2">
                            <ShieldAlert className="h-4 w-4 text-destructive" />
                            <span className="font-bold">بروتوكول VL2</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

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

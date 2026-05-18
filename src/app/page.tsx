
"use client"

import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { FileText, ClipboardCheck, ShieldAlert, Car } from "lucide-react"

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary flex items-center gap-2">
              <Car className="h-5 w-5" />
              Technical Inspection Forge
            </h1>
          </div>
        </header>

        <main className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] p-6 bg-slate-50/50">
          <div className="max-w-4xl w-full text-center space-y-12">
            <div className="space-y-4">
              <h2 className="text-4xl font-extrabold tracking-tight text-slate-900">إختر نوع الفحص الفني</h2>
              <p className="text-lg text-muted-foreground">يرجى اختيار البروتوكول المناسب لبدء عملية إصدار التقرير الفني للمركبة.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Button PL */}
              <Button asChild size="lg" className="h-56 flex flex-col gap-6 text-2xl font-black bg-primary hover:bg-primary/90 shadow-xl transition-all hover:scale-105 rounded-2xl">
                <Link href="/new-inspection?protocol=PL">
                  <div className="bg-white/20 p-4 rounded-full">
                    <FileText className="h-12 w-12" />
                  </div>
                  <span>PL</span>
                </Link>
              </Button>

              {/* Button VL1 */}
              <Button asChild size="lg" className="h-56 flex flex-col gap-6 text-2xl font-black bg-accent text-accent-foreground hover:bg-accent/90 shadow-xl transition-all hover:scale-105 rounded-2xl">
                <Link href="/new-inspection?protocol=VL1">
                  <div className="bg-black/10 p-4 rounded-full">
                    <ClipboardCheck className="h-12 w-12" />
                  </div>
                  <span>VL1</span>
                </Link>
              </Button>

              {/* Button VL2 */}
              <Button asChild size="lg" variant="outline" className="h-56 flex flex-col gap-6 text-2xl font-black border-4 border-primary text-primary hover:bg-primary/5 shadow-xl transition-all hover:scale-105 rounded-2xl">
                <Link href="/new-inspection?protocol=VL2">
                  <div className="bg-primary/10 p-4 rounded-full">
                    <ShieldAlert className="h-12 w-12" />
                  </div>
                  <span>VL2</span>
                </Link>
              </Button>
            </div>

            <div className="pt-8">
              <p className="text-sm text-muted-foreground italic">سيتم توجيهك مباشرة إلى نموذج إدخال البيانات الفنية بناءً على اختيارك.</p>
            </div>
          </div>
        </main>
      </SidebarInset>
    </div>
  )
}

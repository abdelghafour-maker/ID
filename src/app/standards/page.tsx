
"use client"

import { useState, useEffect } from "react"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Trash2, 
  Layers, 
  Hash, 
  Binary,
  Search,
  BookOpen,
  Tag
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"

export default function StandardsPage() {
  const { toast } = useToast()
  const [standards, setStandards] = useState<any>({ PL: [], VL1: [], VL2: [] })
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('tech_forge_standards') || '{"PL":[],"VL1":[],"VL2":[]}')
    setStandards(saved)
  }, [])

  const handleDelete = (protocol: string, id: string) => {
    const updated = { ...standards }
    updated[protocol] = updated[protocol].filter((s: any) => s.id !== id)
    localStorage.setItem('tech_forge_standards', JSON.stringify(updated))
    setStandards(updated)
    toast({
      title: "تم الحذف",
      description: "تمت إزالة المعيار من المكتبة بنجاح.",
    })
  }

  const protocols = ["PL", "VL1", "VL2"]

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">إدارة مكتبة المعايير</h1>
          </div>
        </header>

        <main className="p-6 max-w-5xl mx-auto w-full">
          <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900">مكتبة المتيريال والـ CRC</h1>
              <p className="text-slate-500">إدارة وحذف القيم المحفوظة. سيتم جلبها تلقائياً عند اختيار الفئة في صفحة الفحص.</p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="بحث برقم أو تصنيف..." 
                className="pl-10 h-11 rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8">
            {protocols.map((proto) => (
              <Card key={proto} className="border-none shadow-xl overflow-hidden rounded-2xl">
                <CardHeader className="bg-slate-900 text-white p-6">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-accent border-accent text-lg px-4 py-1 font-black">
                        {proto}
                      </Badge>
                      <div>
                        <CardTitle className="text-lg">بروتوكول {proto}</CardTitle>
                        <CardDescription className="text-slate-400">
                          {standards[proto]?.length || 0} قيم محفوظة
                        </CardDescription>
                      </div>
                    </div>
                    <Layers className="h-6 w-6 text-slate-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {standards[proto]?.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {standards[proto]
                        .filter((s: any) => 
                          s.materialNumber.includes(searchTerm) || 
                          s.crcNumber.includes(searchTerm) ||
                          (s.category && s.category.toLowerCase().includes(searchTerm.toLowerCase()))
                        )
                        .map((s: any) => (
                        <div key={s.id} className="p-6 flex flex-col sm:flex-row justify-between items-center hover:bg-slate-50 transition-colors gap-4">
                          <div className="flex flex-col sm:flex-row gap-8 w-full sm:w-auto">
                            <div className="flex items-center gap-3 min-w-[100px]">
                              <div className="bg-accent/10 p-2 rounded-lg">
                                <Tag className="h-4 w-4 text-accent" />
                              </div>
                              <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">الفئة</p>
                                <p className="font-black text-primary text-xl">{s.category || '-'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="bg-primary/10 p-2 rounded-lg">
                                <Hash className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">Material No.</p>
                                <p className="font-mono font-bold text-slate-700">{s.materialNumber}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="bg-amber-100 p-2 rounded-lg">
                                <Binary className="h-4 w-4 text-amber-700" />
                              </div>
                              <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">CRC No.</p>
                                <p className="font-mono font-bold text-slate-700">{s.crcNumber}</p>
                              </div>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDelete(proto, s.id)}
                            className="text-slate-400 hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 text-center">
                      <BookOpen className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                      <p className="text-slate-400 font-medium">لا توجد بيانات محفوظة لهذا البروتوكول.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
      </SidebarInset>
    </div>
  )
}


"use client"

import { useState, useEffect } from "react"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Trash2, 
  Hash, 
  Binary,
  Search,
  BookOpen,
  Tag,
  AlertTriangle,
  XCircle
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function StandardsPage() {
  const { toast } = useToast()
  const [library, setLibrary] = useState<any>({ PL: {}, VL1: {}, VL2: {} })
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    // Corrected to use tech_forge_library_v5 to match NewInspectionPage
    const saved = JSON.parse(localStorage.getItem('tech_forge_library_v5') || '{"PL":{},"VL1":{},"VL2":{}}')
    setLibrary(saved)
  }, [])

  const handleDelete = (protocol: string, category: string) => {
    const updated = { ...library }
    if (updated[protocol]) {
      delete updated[protocol][category]
      localStorage.setItem('tech_forge_library_v5', JSON.stringify(updated))
      setLibrary(updated)
      toast({
        title: "تم الحذف",
        description: `تمت إزالة بيانات الصنف ${category} بنجاح.`,
      })
    }
  }

  const handleClearAll = (protocol: string) => {
    const updated = { ...library }
    updated[protocol] = {}
    localStorage.setItem('tech_forge_library_v5', JSON.stringify(updated))
    setLibrary(updated)
    toast({
      title: "تم مسح الكل",
      description: `تم حذف جميع البيانات لبروتوكول ${protocol} بنجاح.`,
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

        <main className="p-6 w-full">
          <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900">مكتبة الأصناف والمعايير</h1>
              <p className="text-slate-500">إدارة البيانات الخاصة بكل صنف. يتم جلبها آلياً عند اختيار الصنف.</p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="بحث في الأصناف..." 
                className="pl-10 h-11 rounded-xl shadow-sm border-slate-200"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8">
            {protocols.map((proto) => {
              const protoData = library[proto] || {}
              const categories = Object.keys(protoData).filter(cat => 
                cat.toLowerCase().includes(searchTerm.toLowerCase()) ||
                protoData[cat].materialNumber.includes(searchTerm) ||
                protoData[cat].crcNumber.includes(searchTerm)
              )

              return (
                <Card key={proto} className="border-none shadow-xl overflow-hidden rounded-2xl bg-white">
                  <CardHeader className="bg-slate-900 text-white p-6">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-accent border-accent text-lg px-4 py-1 font-black">
                          {proto}
                        </Badge>
                        <div>
                          <CardTitle className="text-lg">بروتوكول {proto}</CardTitle>
                          <CardDescription className="text-slate-400">
                            {categories.length} أصناف معرفة
                          </CardDescription>
                        </div>
                      </div>
                      {categories.length > 0 && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300 hover:bg-red-400/10 gap-2 font-bold">
                              <XCircle className="h-4 w-4" /> مسح الكل
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-3xl border-none">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-2xl font-black flex items-center gap-2">
                                <AlertTriangle className="h-6 w-6 text-destructive" /> هل أنت متأكد؟
                              </AlertDialogTitle>
                              <AlertDialogDescription className="text-lg">
                                سيتم حذف جميع بيانات الأصناف لبروتوكول <span className="font-black text-slate-900">{proto}</span> بشكل نهائي.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="gap-2">
                              <AlertDialogCancel className="rounded-xl font-bold">إلغاء</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleClearAll(proto)}
                                className="bg-destructive hover:bg-destructive/90 rounded-xl font-bold"
                              >
                                نعم، امسح الكل
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    {categories.length > 0 ? (
                      <div className="divide-y divide-slate-100">
                        {categories.map((cat) => (
                          <div key={cat} className="p-6 flex flex-col sm:flex-row justify-between items-center hover:bg-slate-50 transition-colors gap-4">
                            <div className="flex flex-col sm:flex-row gap-8 w-full sm:w-auto">
                              <div className="flex items-center gap-3 min-w-[100px]">
                                <div className="bg-accent/10 p-2 rounded-lg">
                                  <Tag className="h-4 w-4 text-accent" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">الصنف</p>
                                  <p className="font-black text-primary text-2xl">{cat}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="bg-primary/10 p-2 rounded-lg">
                                  <Hash className="h-4 w-4 text-primary" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Material No.</p>
                                  <p className="font-mono font-bold text-slate-700">{protoData[cat].materialNumber}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="bg-amber-100 p-2 rounded-lg">
                                  <Binary className="h-4 w-4 text-amber-700" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">CRC No.</p>
                                  <p className="font-mono font-bold text-slate-700">{protoData[cat].crcNumber}</p>
                                </div>
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDelete(proto, cat)}
                              className="text-slate-300 hover:text-destructive hover:bg-destructive/10 rounded-xl"
                            >
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-16 text-center">
                        <div className="bg-slate-50 h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-4">
                          <BookOpen className="h-10 w-10 text-slate-200" />
                        </div>
                        <p className="text-slate-400 font-medium">لا توجد أصناف معرفة لهذا البروتوكول.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </main>
      </SidebarInset>
    </div>
  )
}

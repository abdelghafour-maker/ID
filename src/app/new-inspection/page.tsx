
"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Download, 
  Loader2, 
  Hash,
  Binary,
  FileDown
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile } from "@/lib/file-generator"

function InspectionForm() {
  const { toast } = useToast()
  const searchParams = useSearchParams()
  const protocol = searchParams.get("protocol") || "VL1"
  
  const [formData, setFormData] = useState({
    protocol: protocol,
    materialNumber: "",
    crcNumber: "",
  })

  useEffect(() => {
    if (protocol) {
      setFormData(prev => ({ ...prev, protocol }))
    }
  }, [protocol])

  const handleDownloadReports = () => {
    // نستخدم بيانات افتراضية للحقول المحذوفة لضمان عمل منشئ الملفات
    const mockData: any = {
      protocol: formData.protocol,
      vehicle: {
        make: "Standard",
        model: "Vehicle",
        vin: "VIN-REQUIRED-001",
        year: 2024,
        odometer: 0,
        vehicleType: "car",
        materialNumber: formData.materialNumber,
        crcNumber: formData.crcNumber,
      },
      inspectionDate: new Date().toISOString(),
      inspectorName: "Technical Forge",
      inspectionItems: [],
      overallCondition: "Inspection Completed",
    }

    const formats: ('p' | 'o' | 'f' | 's' | 'r')[] = ['p', 'o', 'f', 's', 'r']
    formats.forEach(f => {
      const { fileName, content } = generateInspectionFile(f, mockData)
      downloadFile(fileName, content)
    })
    
    toast({
      title: "تم استخراج الملفات",
      description: "تم تحميل ملفات الفحص التقني بنجاح.",
    })
  }

  return (
    <main className="p-6 max-w-2xl mx-auto w-full flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
      <div className="mb-8 text-center w-full">
        <h1 className="text-3xl font-black text-primary mb-2">Technical Inspection</h1>
        <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block">
          PROTOCOL: {protocol}
        </div>
      </div>

      <Card className="border-none shadow-2xl w-full overflow-hidden rounded-2xl">
        <CardHeader className="bg-primary text-white p-8">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <FileDown className="h-6 w-6" />
            إصدار التقرير الفني
          </CardTitle>
          <CardDescription className="text-primary-foreground/80">يرجى إدخال البيانات المطلوبة لإتمام العملية.</CardDescription>
        </CardHeader>
        
        <CardContent className="p-8 space-y-8">
          {protocol === "PL" ? (
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-3">
                <Label htmlFor="material" className="flex items-center gap-2 text-lg font-bold text-slate-700">
                  <Hash className="h-5 w-5 text-primary" /> رقم المتيريال (Material No.)
                </Label>
                <Input 
                  id="material" 
                  placeholder="أدخل رقم المتيريال هنا" 
                  value={formData.materialNumber} 
                  onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} 
                  className="h-14 text-lg border-2 focus:ring-primary rounded-xl"
                />
              </div>
              
              <div className="space-y-3">
                <Label htmlFor="crc" className="flex items-center gap-2 text-lg font-bold text-slate-700">
                  <Binary className="h-5 w-5 text-primary" /> رقم CRC
                </Label>
                <Input 
                  id="crc" 
                  placeholder="أدخل رقم الـ CRC هنا" 
                  value={formData.crcNumber} 
                  onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} 
                  className="h-14 text-lg border-2 focus:ring-primary rounded-xl"
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-muted-foreground font-medium">هذا البروتوكول جاهز للتصدير المباشر.</p>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-8 bg-slate-50 border-t flex justify-center">
          <Button 
            onClick={handleDownloadReports} 
            size="lg"
            className="w-full h-16 text-xl font-black bg-accent text-accent-foreground hover:bg-accent/90 shadow-lg rounded-xl transition-all hover:scale-[1.02]"
          >
            <Download className="mr-3 h-6 w-6" /> تحميل ملفات التقرير
          </Button>
        </CardFooter>
      </Card>
      
      <p className="mt-8 text-sm text-muted-foreground italic text-center">
        سيقوم النظام بإنشاء ملفات (.p, .o, .f, .s, .r) بشكل تلقائي.
      </p>
    </main>
  )
}

export default function NewInspectionPage() {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">Technical Report Forge</h1>
          </div>
        </header>

        <Suspense fallback={<div className="p-6 flex justify-center"><Loader2 className="animate-spin" /></div>}>
          <InspectionForm />
        </Suspense>
      </SidebarInset>
    </div>
  )
}

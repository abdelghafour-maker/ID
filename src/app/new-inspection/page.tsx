
"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { 
  Download, 
  Loader2, 
  Hash,
  Binary,
  FileDown,
  Layers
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
    category: "",
  })

  useEffect(() => {
    if (protocol) {
      setFormData(prev => ({ ...prev, protocol }))
    }
  }, [protocol])

  const isFormValid = formData.category !== "" && (protocol !== "PL" || (formData.materialNumber !== "" && formData.crcNumber !== ""))

  const handleDownloadReports = () => {
    if (!formData.category) {
      toast({
        variant: "destructive",
        title: "خطأ في البيانات",
        description: "يرجى اختيار أحد التصنيفات (R, S, F, P, G, O) أولاً.",
      })
      return
    }

    const mockData: any = {
      protocol: formData.protocol,
      vehicle: {
        make: "Technical",
        model: "Forge",
        vin: "FORGE-REF-" + formData.category,
        year: 2024,
        odometer: 0,
        vehicleType: "car",
        materialNumber: formData.materialNumber,
        crcNumber: formData.crcNumber,
      },
      inspectionDate: new Date().toISOString(),
      inspectorName: "Technical Forge",
      inspectionItems: [],
      overallCondition: `Category: ${formData.category}`,
    }

    const formats: ('p' | 'o' | 'f' | 's' | 'r')[] = ['p', 'o', 'f', 's', 'r']
    formats.forEach(f => {
      const { fileName, content } = generateInspectionFile(f, mockData)
      downloadFile(fileName, content)
    })
    
    toast({
      title: "تم استخراج الملفات",
      description: `تم تحميل ملفات الفحص بنجاح تحت تصنيف ${formData.category}.`,
    })
  }

  const categories = ['R', 'S', 'F', 'P', 'G', 'O']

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
          <CardDescription className="text-primary-foreground/80">يرجى تحديد التصنيف وإدخال البيانات المطلوبة.</CardDescription>
        </CardHeader>
        
        <CardContent className="p-8 space-y-8">
          {/* Category Selection - Mandatory */}
          <div className="space-y-4">
            <Label className="flex items-center gap-2 text-lg font-bold text-slate-700">
              <Layers className="h-5 w-5 text-primary" /> نوع التصنيف (إجباري)
            </Label>
            <RadioGroup 
              value={formData.category} 
              onValueChange={(val) => setFormData({...formData, category: val})}
              className="grid grid-cols-3 sm:grid-cols-6 gap-2"
            >
              {categories.map((cat) => (
                <div key={cat} className="flex flex-col items-center gap-2 border p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <RadioGroupItem value={cat} id={`cat-${cat}`} className="sr-only" />
                  <Label 
                    htmlFor={`cat-${cat}`} 
                    className={`text-2xl font-black cursor-pointer ${formData.category === cat ? 'text-primary' : 'text-slate-400'}`}
                  >
                    {cat}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {protocol === "PL" && (
            <div className="grid grid-cols-1 gap-6 pt-4 border-t">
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
          )}
        </CardContent>

        <CardFooter className="p-8 bg-slate-50 border-t flex justify-center">
          <Button 
            onClick={handleDownloadReports} 
            size="lg"
            disabled={!isFormValid}
            className={`w-full h-16 text-xl font-black shadow-lg rounded-xl transition-all ${
              isFormValid 
              ? "bg-accent text-accent-foreground hover:bg-accent/90 hover:scale-[1.02]" 
              : "bg-slate-300 text-slate-500 cursor-not-allowed"
            }`}
          >
            <Download className="mr-3 h-6 w-6" /> تحميل ملفات التقرير
          </Button>
        </CardFooter>
      </Card>
      
      <p className="mt-8 text-sm text-muted-foreground italic text-center">
        سيقوم النظام بإنشاء ملفات (.p, .o, .f, .s, .r) بشكل تلقائي بناءً على التصنيف المختار.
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

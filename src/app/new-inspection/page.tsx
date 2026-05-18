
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
  Layers,
  Car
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

    // Generate and download the technical files
    const formats: ('p' | 'o' | 'f' | 's' | 'r')[] = ['p', 'o', 'f', 's', 'r']
    formats.forEach(f => {
      const { fileName, content } = generateInspectionFile(f, mockData)
      downloadFile(fileName, content)
    })
    
    toast({
      title: "تم استخراج ملفات التقرير",
      description: `تم إنشاء وتحميل ملفات الفحص بنجاح بالتنسيق التقني المطلوب.`,
    })
  }

  const categories = ['R', 'S', 'F', 'P', 'G', 'O']

  return (
    <main className="p-6 max-w-2xl mx-auto w-full flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
      <div className="mb-8 text-center w-full">
        <div className="bg-primary p-4 rounded-2xl inline-block mb-4 shadow-xl">
          <Car className="h-10 w-10 text-white" />
        </div>
        <h1 className="text-3xl font-black text-slate-900 mb-2">إصدار تقرير فني</h1>
        <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block text-sm">
          بروتوكول الفحص: {protocol}
        </div>
      </div>

      <Card className="border-none shadow-2xl w-full overflow-hidden rounded-3xl">
        <CardHeader className="bg-slate-900 text-white p-8">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <FileDown className="h-6 w-6 text-accent" />
            بيانات التقرير المطلوب
          </CardTitle>
          <CardDescription className="text-slate-400">يرجى ملء الحقول الإجبارية لاستخراج الملفات.</CardDescription>
        </CardHeader>
        
        <CardContent className="p-8 space-y-8">
          {/* Category Selection - Mandatory */}
          <div className="space-y-4">
            <Label className="flex items-center gap-2 text-lg font-bold text-slate-700">
              <Layers className="h-5 w-5 text-primary" /> اختيار التصنيف (إجباري)
            </Label>
            <RadioGroup 
              value={formData.category} 
              onValueChange={(val) => setFormData({...formData, category: val})}
              className="grid grid-cols-3 sm:grid-cols-6 gap-3"
            >
              {categories.map((cat) => (
                <div key={cat} className="relative">
                  <RadioGroupItem value={cat} id={`cat-${cat}`} className="sr-only" />
                  <Label 
                    htmlFor={`cat-${cat}`} 
                    className={`flex items-center justify-center h-14 w-full text-xl font-black rounded-xl border-2 transition-all cursor-pointer ${
                      formData.category === cat 
                      ? 'border-primary bg-primary text-white shadow-lg' 
                      : 'border-slate-200 text-slate-400 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {protocol === "PL" && (
            <div className="grid grid-cols-1 gap-6 pt-6 border-t border-slate-100">
              <div className="space-y-3">
                <Label htmlFor="material" className="flex items-center gap-2 text-lg font-bold text-slate-700">
                  <Hash className="h-5 w-5 text-primary" /> رقم المتيريال (Material No.)
                </Label>
                <Input 
                  id="material" 
                  placeholder="أدخل الرقم هنا" 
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
                  placeholder="أدخل رقم الـ CRC" 
                  value={formData.crcNumber} 
                  onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} 
                  className="h-14 text-lg border-2 focus:ring-primary rounded-xl"
                />
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-8 bg-slate-50 border-t border-slate-100 flex justify-center">
          <Button 
            onClick={handleDownloadReports} 
            size="lg"
            disabled={!isFormValid}
            className={`w-full h-16 text-xl font-black shadow-lg rounded-2xl transition-all ${
              isFormValid 
              ? "bg-accent text-accent-foreground hover:bg-accent/90 hover:scale-[1.01]" 
              : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            <Download className="mr-3 h-6 w-6" /> تحميل التقرير الفني
          </Button>
        </CardFooter>
      </Card>
      
      <p className="mt-8 text-sm text-slate-400 text-center font-medium max-w-sm">
        عند الضغط على التحميل، سيتم إصدار ملف .r يحتوي على بيانات المتيريال والـ CRC بالتنسيق التقني المعتمد.
      </p>
    </main>
  )
}

export default function NewInspectionPage() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">Technical Report Forge</h1>
          </div>
        </header>

        <Suspense fallback={<div className="p-6 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
          <InspectionForm />
        </Suspense>
      </SidebarInset>
    </div>
  )
}

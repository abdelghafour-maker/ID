
"use client"

import { useState, useEffect, Suspense, useRef } from "react"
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
  Car,
  Upload,
  FileText,
  X,
  Save,
  Library,
  Sparkles,
  RotateCcw
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile, formatTechnicalTimestamp } from "@/lib/file-generator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

function InspectionForm() {
  const { toast } = useToast()
  const searchParams = useSearchParams()
  const protocol = searchParams.get("protocol") || "VL1"
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [formData, setFormData] = useState({
    protocol: protocol,
    materialNumber: "",
    crcNumber: "",
    category: "",
  })

  const [uploadedFile, setUploadedFile] = useState<{ name: string, content: string } | null>(null)
  const [savedStandards, setSavedStandards] = useState<any[]>([])

  useEffect(() => {
    if (protocol) {
      setFormData(prev => ({ ...prev, protocol }))
      loadSavedStandards(protocol)
    }
  }, [protocol])

  // جلب تلقائي للبيانات عند تغيير الفئة (Category)
  useEffect(() => {
    if (formData.category && savedStandards.length > 0) {
      // البحث عن آخر سجل محفوظ لهذه الفئة في هذا البروتوكول
      const match = [...savedStandards].reverse().find(s => s.category === formData.category)
      if (match) {
        setFormData(prev => ({
          ...prev,
          materialNumber: match.materialNumber,
          crcNumber: match.crcNumber
        }))
        toast({
          title: "تم الجلب التلقائي",
          description: `تم تعبئة بيانات الفئة ${formData.category} من المكتبة.`,
        })
      }
    }
  }, [formData.category, savedStandards, toast])

  const loadSavedStandards = (proto: string) => {
    const saved = JSON.parse(localStorage.getItem('tech_forge_standards') || '{}')
    setSavedStandards(saved[proto] || [])
  }

  const handleResetForm = () => {
    setFormData({
      ...formData,
      materialNumber: "",
      crcNumber: "",
      category: "",
    })
    setUploadedFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
    toast({
      description: "تمت إعادة تعيين الحقول.",
    })
  }

  const handleSaveToLibrary = () => {
    if (!formData.materialNumber || !formData.crcNumber || !formData.category) {
      toast({
        variant: "destructive",
        title: "بيانات ناقصة",
        description: "يرجى اختيار الفئة وإدخال رقم المتيريال والـ CRC أولاً.",
      })
      return
    }

    const saved = JSON.parse(localStorage.getItem('tech_forge_standards') || '{}')
    if (!saved[protocol]) saved[protocol] = []
    
    // منع التكرار لنفس الفئة والقيم
    const isDuplicate = saved[protocol].some((s: any) => 
      s.category === formData.category && 
      s.materialNumber === formData.materialNumber && 
      s.crcNumber === formData.crcNumber
    )

    if (isDuplicate) {
      toast({
        description: "هذه البيانات محفوظة بالفعل في المكتبة.",
      })
      return
    }

    const newEntry = {
      id: Date.now().toString(),
      materialNumber: formData.materialNumber,
      crcNumber: formData.crcNumber,
      category: formData.category,
      label: `${formData.category} - متيريال: ${formData.materialNumber}`
    }

    saved[protocol].push(newEntry)
    localStorage.setItem('tech_forge_standards', JSON.stringify(saved))
    loadSavedStandards(protocol)
    
    toast({
      title: "تم الحفظ",
      description: `تم حفظ إعدادات الفئة ${formData.category} في المكتبة.`,
    })
  }

  const handleLoadStandard = (id: string) => {
    const standard = savedStandards.find(s => s.id === id)
    if (standard) {
      setFormData(prev => ({
        ...prev,
        materialNumber: standard.materialNumber,
        crcNumber: standard.crcNumber,
        category: standard.category || prev.category
      }))
    }
  }

  const isFormValid = formData.category !== "" && formData.materialNumber !== "" && formData.crcNumber !== ""

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        setUploadedFile({ name: file.name, content })
        toast({
          title: "تم رفع الملف",
          description: `تمت قراءة ملف ${file.name} بنجاح.`,
        })
      }
      reader.readAsText(file)
    }
  }

  const handleRemoveFile = () => {
    setUploadedFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleDownloadReports = () => {
    const techTimestamp = formatTechnicalTimestamp(new Date())
    let finalContent = ""
    let fileName = ""
    const category = formData.category

    if (uploadedFile) {
      let content = uploadedFile.content
      // استبدال رقم المتيريال في محتويات الملف المرفوع
      content = content.replace(/(0320=)(.*)(\.)([RSFPG O])/gi, `$1${formData.materialNumber}$3${category}`)
      // استبدال الـ CRC في محتويات الملف المرفوع
      content = content.replace(/(\[CRC\][\s\S]*?0320=)(.*)/g, `$1${formData.crcNumber}`)
      
      // تحديث الطوابع الزمنية بناءً على الفئة
      if (category === 'R') {
        content = content.replace(/(0403=)(.*)/g, `$1${techTimestamp}`)
      } else if (category === 'S') {
        content = content.replace(/(0416=)(.*)/g, `$1${techTimestamp}`)
      } else if (category === 'F') {
        content = content.replace(/(0427=)(.*)/g, `$1${techTimestamp}`)
        content = content.replace(/(0450=)(.*)/g, `$1${techTimestamp}`)
        content = content.replace(/(0468=)(.*)/g, `$1${techTimestamp}`)
      } else if (category === 'O') {
        content = content.replace(/(0543=)(.*)/g, `$1${techTimestamp}`)
      }

      finalContent = content
      fileName = uploadedFile.name
    } else {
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
      
      const { fileName: genName, content: genContent } = generateInspectionFile(category.toLowerCase() as any, mockData)
      finalContent = genContent
      fileName = genName
    }

    downloadFile(fileName, finalContent)
    
    toast({
      title: "تم استخراج ملف التقرير",
      description: `تم تعديل وتحميل الملف بنجاح للفئة ${category}.`,
    })
  }

  const categories = ['R', 'S', 'F', 'P', 'G', 'O']

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1 flex items-center justify-between">
            <h1 className="text-xl font-bold text-primary">Technical Report Forge</h1>
            <Button variant="ghost" size="sm" onClick={handleResetForm} className="text-slate-400 hover:text-primary gap-2 font-bold">
              <RotateCcw className="h-4 w-4" /> إعادة تعيين
            </Button>
          </div>
        </header>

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

          <Card className="border-none shadow-2xl w-full overflow-hidden rounded-3xl bg-white">
            <CardHeader className="bg-slate-900 text-white p-8">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <FileDown className="h-6 w-6 text-accent" />
                    بيانات التقرير المطلوب
                  </CardTitle>
                  <CardDescription className="text-slate-400">سيتم جلب البيانات تلقائياً عند اختيار الفئة.</CardDescription>
                </div>
                {savedStandards.length > 0 && (
                  <Select onValueChange={handleLoadStandard}>
                    <SelectTrigger className="w-[180px] bg-white/10 border-white/20 text-white font-bold rounded-xl h-11">
                      <Library className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="تبديل يدوي" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-xl">
                      {savedStandards.map((s) => (
                        <SelectItem key={s.id} value={s.id} className="font-bold">
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </CardHeader>
            
            <CardContent className="p-8 space-y-8">
              {/* رفع ملف مرجعي */}
              <div className="space-y-4">
                <Label className="flex items-center gap-2 text-lg font-bold text-slate-700">
                  <Upload className="h-5 w-5 text-primary" /> رفع ملف مرجعي (اختياري)
                </Label>
                {!uploadedFile ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                  >
                    <div className="bg-slate-100 p-4 rounded-full group-hover:bg-primary/10 transition-colors">
                      <Upload className="h-8 w-8 text-slate-400 group-hover:text-primary" />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-slate-600">اضغط لرفع الملف</p>
                      <p className="text-xs text-slate-400">يدعم ملفات النص والـ .r أو .s أو .f أو .o</p>
                    </div>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      className="hidden" 
                      accept=".r,.s,.f,.o,.txt"
                    />
                  </div>
                ) : (
                  <div className="bg-slate-50 border-2 border-primary/20 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-lg">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-sm truncate max-w-[200px]">{uploadedFile.name}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">تم التحميل بنجاح</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={handleRemoveFile} className="text-slate-400 hover:text-destructive rounded-full">
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* اختيار التصنيف */}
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

              {/* مدخلات المتيريال والـ CRC */}
              <div className="grid grid-cols-1 gap-6 pt-6 border-t border-slate-100">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="material" className="flex items-center gap-2 text-lg font-bold text-slate-700">
                      <Hash className="h-5 w-5 text-primary" /> رقم المتيريال (Material No.)
                    </Label>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={handleSaveToLibrary}
                      className="text-primary font-bold hover:bg-primary/10 gap-1 rounded-lg"
                    >
                      <Save className="h-4 w-4" /> حفظ في المكتبة
                    </Button>
                  </div>
                  <div className="relative">
                    <Input 
                      id="material" 
                      placeholder="أدخل الرقم هنا" 
                      value={formData.materialNumber} 
                      onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} 
                      className="h-14 text-lg border-2 border-slate-100 focus:border-primary focus:ring-0 rounded-xl bg-slate-50/30"
                    />
                    {formData.category && savedStandards.some(s => s.category === formData.category) && (
                      <div className="absolute left-3 top-1/2 -translate-y-1/2">
                        <Sparkles className="h-5 w-5 text-accent animate-pulse" />
                      </div>
                    )}
                  </div>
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
                    className="h-14 text-lg border-2 border-slate-100 focus:border-primary focus:ring-0 rounded-xl bg-slate-50/30"
                  />
                </div>
              </div>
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
                <Download className="mr-3 h-6 w-6" /> {uploadedFile ? "تعديل وتحميل الملف" : "تحميل التقرير الفني"}
              </Button>
            </CardFooter>
          </Card>
        </main>
      </SidebarInset>
    </div>
  )
}

export default function NewInspectionPage() {
  return (
    <Suspense fallback={<div className="p-6 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
      <InspectionForm />
    </Suspense>
  )
}

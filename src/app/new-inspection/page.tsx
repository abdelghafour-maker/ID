"use client"

import { useState, useEffect, Suspense, useRef, useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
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
  RotateCcw,
  Activity,
  Gauge
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile, formatTechnicalTimestamp } from "@/lib/file-generator"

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
  const [library, setLibrary] = useState<any>({})

  // استخراج البيانات التقنية من الملف للعرض
  const parsedData = useMemo(() => {
    if (!uploadedFile) return null;
    const content = uploadedFile.content;
    const data: Record<string, string> = {};
    const lines = content.split('\n');
    lines.forEach(line => {
      if (line.includes('=')) {
        const [key, value] = line.split('=');
        data[key.trim()] = value.trim();
      }
    });
    return data;
  }, [uploadedFile]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('tech_forge_library_v2') || '{}')
    setLibrary(saved)
  }, [])

  useEffect(() => {
    if (formData.category && library[protocol] && library[protocol][formData.category]) {
      const data = library[protocol][formData.category]
      setFormData(prev => ({
        ...prev,
        materialNumber: data.materialNumber,
        crcNumber: data.crcNumber
      }))
      toast({
        title: "تم الجلب التلقائي",
        description: `تم تعبئة بيانات الصنف ${formData.category} المحفوظة مسبقاً.`,
      })
    } else if (formData.category) {
      setFormData(prev => ({
        ...prev,
        materialNumber: "",
        crcNumber: ""
      }))
    }
  }, [formData.category, protocol, library, toast])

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
        description: "يرجى اختيار الصنف وإدخال رقم المتيريال والـ CRC أولاً.",
      })
      return
    }

    const updatedLibrary = { ...library }
    if (!updatedLibrary[protocol]) updatedLibrary[protocol] = {}
    
    updatedLibrary[protocol][formData.category] = {
      materialNumber: formData.materialNumber,
      crcNumber: formData.crcNumber,
      updatedAt: new Date().toISOString()
    }

    localStorage.setItem('tech_forge_library_v2', JSON.stringify(updatedLibrary))
    setLibrary(updatedLibrary)
    
    toast({
      title: "تم الحفظ",
      description: `تم حفظ بيانات الصنف ${formData.category} في المكتبة بنجاح.`,
    })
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
          description: `تمت قراءة ملف ${file.name} بنجاح واستخراج البيانات.`,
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
      content = content.replace(/(0320=)(.*)(\.)([RSFPG O])/gi, `$1${formData.materialNumber}$3${category}`)
      content = content.replace(/(\[CRC\][\s\S]*?0320=)(.*)/g, `$1${formData.crcNumber}`)
      
      if (category === 'R') content = content.replace(/(0403=)(.*)/g, `$1${techTimestamp}`)
      else if (category === 'S') content = content.replace(/(0416=)(.*)/g, `$1${techTimestamp}`)
      else if (category === 'F') {
        content = content.replace(/(0427=)(.*)/g, `$1${techTimestamp}`)
        content = content.replace(/(0450=)(.*)/g, `$1${techTimestamp}`)
        content = content.replace(/(0468=)(.*)/g, `$1${techTimestamp}`)
      } else if (category === 'O') content = content.replace(/(0543=)(.*)/g, `$1${techTimestamp}`)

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
      description: `تم تعديل وتحميل ملف الصنف ${category} بنجاح.`,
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

        <main className="p-6 max-w-4xl mx-auto w-full space-y-8">
          <div className="text-center w-full pt-4">
            <div className="bg-primary p-4 rounded-2xl inline-block mb-4 shadow-xl">
              <Car className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2">إصدار تقرير فني</h1>
            <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block text-sm">
              بروتوكول الفحص: {protocol}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Form Card */}
            <Card className="border-none shadow-2xl overflow-hidden rounded-3xl bg-white">
              <CardHeader className="bg-slate-900 text-white p-6">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <FileDown className="h-6 w-6 text-accent" />
                  بيانات الصنف المطلوبة
                </CardTitle>
                <CardDescription className="text-slate-400">سيتم جلب بيانات الصنف المحفوظة تلقائياً.</CardDescription>
              </CardHeader>
              
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <Label className="flex items-center gap-2 text-md font-bold text-slate-700">
                    <Layers className="h-4 w-4 text-primary" /> اختيار التصنيف (إجباري)
                  </Label>
                  <RadioGroup 
                    value={formData.category} 
                    onValueChange={(val) => setFormData({...formData, category: val})}
                    className="grid grid-cols-3 sm:grid-cols-6 gap-2"
                  >
                    {categories.map((cat) => (
                      <div key={cat} className="relative">
                        <RadioGroupItem value={cat} id={`cat-${cat}`} className="sr-only" />
                        <Label 
                          htmlFor={`cat-${cat}`} 
                          className={`flex items-center justify-center h-12 w-full text-lg font-black rounded-xl border-2 transition-all cursor-pointer ${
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

                <div className="space-y-4">
                  <Label className="flex items-center gap-2 text-md font-bold text-slate-700">
                    <Upload className="h-4 w-4 text-primary" /> رفع ملف مرجعي (اختياري)
                  </Label>
                  {!uploadedFile ? (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                    >
                      <Upload className="h-6 w-6 text-slate-400 group-hover:text-primary" />
                      <p className="font-bold text-slate-600 text-sm">اضغط لرفع الملف</p>
                      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                    </div>
                  ) : (
                    <div className="bg-slate-50 border-2 border-primary/20 rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        <span className="font-bold text-slate-700 text-xs truncate max-w-[150px]">{uploadedFile.name}</span>
                      </div>
                      <Button variant="ghost" size="icon" onClick={handleRemoveFile} className="h-8 w-8 text-slate-400 hover:text-destructive">
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="material" className="text-sm font-bold text-slate-700">رقم المتيريال</Label>
                      <Button variant="ghost" size="sm" onClick={handleSaveToLibrary} className="text-primary text-xs font-bold h-7 gap-1">
                        <Save className="h-3 w-3" /> حفظ
                      </Button>
                    </div>
                    <Input id="material" value={formData.materialNumber} onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} className="h-10 font-mono text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="crc" className="text-sm font-bold text-slate-700">رقم CRC</Label>
                    <Input id="crc" value={formData.crcNumber} onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} className="h-10 font-mono text-sm" />
                  </div>
                </div>
              </CardContent>

              <CardFooter className="p-6 bg-slate-50 border-t border-slate-100">
                <Button onClick={handleDownloadReports} disabled={!isFormValid} className="w-full h-12 text-lg font-black rounded-xl">
                  <Download className="mr-2 h-5 w-5" /> {uploadedFile ? "تعديل وتحميل" : "تحميل التقرير"}
                </Button>
              </CardFooter>
            </Card>

            {/* Technical Data Insights Card */}
            <Card className="border-none shadow-xl overflow-hidden rounded-3xl bg-[#fdfdf3] border border-[#e6e6c8]">
              <CardHeader className="bg-[#e9e9d1] border-b border-[#d1d1b5] p-4 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-black text-[#6d6d45] flex items-center gap-2 uppercase tracking-tighter">
                    <Activity className="h-4 w-4" /> Technical Insights
                  </CardTitle>
                </div>
                {uploadedFile && (
                  <Badge variant="outline" className="bg-[#6d6d45] text-white border-none text-[10px]">
                    Extracted from {uploadedFile.name}
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-[11px] font-medium text-[#5c5c3d]">
                {!parsedData ? (
                  <div className="flex flex-col items-center justify-center py-12 text-[#b5b58c]">
                    <Gauge className="h-8 w-8 mb-2 opacity-20" />
                    <p>يرجى رفع ملف لاستخراج البيانات الفنية</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Opacimetre (O) */}
                    <div className="space-y-2">
                      <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Opacimètre</p>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="flex items-center gap-1"><span>1er</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0533'] || '-'}</span></div>
                        <div className="flex items-center gap-1"><span>2ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0534'] || '-'}</span></div>
                        <div className="flex items-center gap-1"><span>3ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0535'] || '-'}</span></div>
                        <div className="flex items-center gap-1"><span>4ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0536'] || '-'}</span></div>
                        <div className="flex items-center gap-1"><span>5ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0537'] || '-'}</span></div>
                        <div className="flex items-center gap-1 col-span-2"><span>en m-1</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0538'] || '-'}</span></div>
                        <div className="flex items-center gap-1"><span>K</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0539'] || '-'}</span></div>
                      </div>
                    </div>

                    {/* Frein de service (F) */}
                    <div className="space-y-2">
                      <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Frein de service</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between"><span>Forces verticales</span> <span>AV <span className="bg-white border px-1">{parsedData['0422'] || '-'}</span></span> <span>AR <span className="bg-white border px-1">{parsedData['0425'] || '-'}</span></span></div>
                          <div className="flex justify-between"><span>Force (DaN) Simul</span> <span>AVG <span className="bg-white border px-1">{parsedData['0430'] || '-'}</span></span> <span>AVD <span className="bg-white border px-1">{parsedData['0432'] || '-'}</span></span></div>
                          <div className="flex justify-between"><span></span> <span>ARG <span className="bg-white border px-1">{parsedData['0431'] || '-'}</span></span> <span>ARD <span className="bg-white border px-1">{parsedData['0433'] || '-'}</span></span></div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[9px] font-bold text-[#b5b58c]">Frein de stationnement</p>
                          <div className="flex justify-between"><span>Efficacité globale (%)</span> <span className="bg-white border px-1">{parsedData['0426'] || '-'}</span></div>
                          <p className="text-[9px] font-bold text-[#b5b58c] pt-1">Ripage</p>
                          <div className="flex justify-between"><span>Ripage AV</span> <span className="bg-white border px-1">{parsedData['0401'] || '-'}</span></div>
                        </div>
                      </div>
                    </div>

                    {/* Suspension (S) */}
                    <div className="space-y-2">
                      <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Suspension</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between"><span>Efficacité (%)</span> <span>AVG <span className="bg-white border px-1">{parsedData['0410'] || '-'}</span></span> <span>AVD <span className="bg-white border px-1">{parsedData['0413'] || '-'}</span></span></div>
                          <div className="flex justify-between"><span></span> <span>ARG <span className="bg-white border px-1">{parsedData['0411'] || '-'}</span></span> <span>ARD <span className="bg-white border px-1">{parsedData['0414'] || '-'}</span></span></div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between"><span>Dissymétrie (%)</span> <span>AV <span className="bg-white border px-1">{parsedData['0412'] || '-'}</span></span> <span>AR <span className="bg-white border px-1">{parsedData['0415'] || '-'}</span></span></div>
                        </div>
                      </div>
                    </div>

                    {/* Rabattement (P) */}
                    <div className="space-y-2">
                      <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Rabattement feux de croisement</p>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-1"><span>G</span> <span className="bg-white border px-1 min-w-[30px]">{-2.3}</span></div>
                        <div className="flex items-center gap-1"><span>D</span> <span className="bg-white border px-1 min-w-[30px]">{-2.2}</span></div>
                        <div className="flex items-center gap-1"><span>Hauteur</span> <span className="bg-white border px-1 min-w-[30px]">0.85</span></div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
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

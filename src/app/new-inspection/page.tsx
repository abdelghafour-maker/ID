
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
import { Switch } from "@/components/ui/switch"
import { 
  Download, 
  Loader2, 
  Layers,
  Car,
  Upload,
  FileText,
  X,
  Save,
  RotateCcw,
  Activity,
  Gauge,
  Clock
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile, formatTechnicalTimestamp } from "@/lib/file-generator"

function InspectionForm() {
  const { toast } = useToast()
  const searchParams = useSearchParams()
  const protocol = searchParams.get("protocol") || "VL1"
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [mounted, setMounted] = useState(false)
  const [formData, setFormData] = useState({
    protocol: protocol,
    materialNumber: "",
    crcNumber: "",
    category: "",
    useCurrentTime: true,
    customTimestamp: ""
  })

  const [uploadedFile, setUploadedFile] = useState<{ name: string, content: string } | null>(null)
  const [library, setLibrary] = useState<any>({ PL: {}, VL1: {}, VL2: {} })

  // استخراج البيانات التقنية من الملف للعرض بشكل ديناميكي من قسم [MESURES] حصراً
  const parsedData = useMemo(() => {
    if (!uploadedFile) return null;
    const content = uploadedFile.content;
    const data: Record<string, string> = {};
    const lines = content.split(/\r?\n/);
    let isInMesures = false;

    lines.forEach(line => {
      const cleanLine = line.trim();
      if (!cleanLine) return;
      
      const sectionMatch = cleanLine.match(/^\[(.*)\]$/);
      if (sectionMatch) {
        const sectionName = sectionMatch[1].trim().toUpperCase();
        isInMesures = (sectionName === 'MESURES');
        return;
      }

      if (isInMesures && cleanLine.includes('=')) {
        const [key, ...valueParts] = cleanLine.split('=');
        const value = valueParts.join('=');
        if (key) {
          data[key.trim()] = value.trim();
        }
      }
    });
    return data;
  }, [uploadedFile]);

  useEffect(() => {
    setMounted(true)
    const saved = JSON.parse(localStorage.getItem('tech_forge_library_v4') || '{"PL":{},"VL1":{},"VL2":{}}')
    setLibrary(saved)
  }, [])

  // تحديث التوقيت الافتراضي عند فتح الصفحة أو تغيير خيار الوقت
  useEffect(() => {
    if (mounted && formData.useCurrentTime) {
      setFormData(prev => ({ ...prev, customTimestamp: formatTechnicalTimestamp(new Date()) }))
    }
  }, [mounted, formData.useCurrentTime])

  // جلب البيانات تلقائياً عند تغيير الصنف
  useEffect(() => {
    if (formData.category && library[protocol] && library[protocol][formData.category]) {
      const data = library[protocol][formData.category]
      setFormData(prev => ({
        ...prev,
        materialNumber: data.materialNumber,
        crcNumber: data.crcNumber
      }))
    } else if (formData.category) {
      setFormData(prev => ({
        ...prev,
        materialNumber: "",
        crcNumber: ""
      }))
    }
  }, [formData.category, protocol, library])

  const handleResetForm = () => {
    setFormData({
      ...formData,
      materialNumber: "",
      crcNumber: "",
      category: "",
      useCurrentTime: true,
      customTimestamp: mounted ? formatTechnicalTimestamp(new Date()) : ""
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

    localStorage.setItem('tech_forge_library_v4', JSON.stringify(updatedLibrary))
    setLibrary(updatedLibrary)
    
    toast({
      title: "تم الحفظ",
      description: `تم حفظ بيانات الصنف ${formData.category} في المكتبة.`,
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
          description: "تم استخراج المعطيات الفنية من قسم [MESURES] بنجاح.",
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
    const techTimestamp = formData.useCurrentTime ? formatTechnicalTimestamp(new Date()) : formData.customTimestamp
    let finalContent = ""
    let fileName = ""
    const category = formData.category

    if (uploadedFile) {
      let content = uploadedFile.content
      const lines = content.split(/\r?\n/);
      const updatedLines = lines.map(line => {
        const cleanLine = line.trim();
        if (cleanLine.startsWith('0320=')) {
          const isCRC = content.indexOf('[CRC]') !== -1 && content.indexOf(line) > content.indexOf('[CRC]');
          return isCRC ? `0320=${formData.crcNumber}` : `0320=${formData.materialNumber}.${category}`;
        }
        // استبدال الوقت في الصنف P لكلا القسمين
        if (category === 'P' && cleanLine.startsWith('0494=')) {
          return `0494=${techTimestamp}`;
        }
        return line;
      });
      content = updatedLines.join('\n');
      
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
          make: "Forge",
          model: "Auto",
          vin: "GEN-" + Math.random().toString(36).substring(7).toUpperCase(),
          year: 2024,
          odometer: 0,
          vehicleType: "car",
          materialNumber: formData.materialNumber,
          crcNumber: formData.crcNumber,
        },
        inspectionDate: new Date().toISOString(),
        inspectorName: "Tech Forge",
        inspectionItems: [],
        overallCondition: `Generated for ${formData.category}`,
      }
      
      const { fileName: genName, content: genContent } = generateInspectionFile(category.toLowerCase() as any, mockData)
      finalContent = genContent
      fileName = genName
    }

    downloadFile(fileName, finalContent)
    
    toast({
      title: "تم استخراج التقرير",
      description: `تم تحميل ملف الصنف ${category} بنجاح.`,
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

        <main className="p-6 w-full space-y-8">
          <div className="text-center w-full pt-4">
            <div className="bg-primary p-4 rounded-2xl inline-block mb-4 shadow-xl">
              <Car className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2">إصدار تقرير فني</h1>
            <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block text-sm">
              بروتوكول الفحص: {protocol}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-6">
              <Card className="border-none shadow-2xl overflow-hidden rounded-3xl bg-white">
                <CardHeader className="bg-slate-900 text-white p-6">
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Layers className="h-6 w-6 text-accent" />
                    بيانات الصنف
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4">
                    <Label className="flex items-center gap-2 text-md font-bold text-slate-700">اختيار التصنيف</Label>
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
                    <Label className="flex items-center gap-2 text-md font-bold text-slate-700">رفع ملف مرجعي</Label>
                    {!uploadedFile ? (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                      >
                        <Upload className="h-6 w-6 text-slate-400 group-hover:text-primary" />
                        <p className="font-bold text-slate-600 text-sm">اضغط للرفع</p>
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
                      <Input id="material" value={formData.materialNumber} onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} className="h-10 font-mono" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="crc" className="text-sm font-bold text-slate-700">رقم CRC</Label>
                      <Input id="crc" value={formData.crcNumber} onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} className="h-10 font-mono" />
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-4">
                  <div className="w-full bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-xs font-bold text-slate-700">وقت التقرير الفني (0494)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 font-bold">وقت الحالي</span>
                        <Switch 
                          checked={formData.useCurrentTime} 
                          onCheckedChange={(checked) => setFormData({...formData, useCurrentTime: checked})}
                        />
                      </div>
                    </div>
                    {!formData.useCurrentTime && (
                      <Input 
                        value={formData.customTimestamp} 
                        onChange={(e) => setFormData({...formData, customTimestamp: e.target.value})}
                        placeholder="DDMMYYYYHHMMSS"
                        className="h-9 font-mono text-center text-xs"
                      />
                    )}
                    {formData.useCurrentTime && mounted && (
                      <div className="text-center font-mono text-[10px] text-primary bg-primary/5 py-1 rounded-lg">
                        {formData.customTimestamp || formatTechnicalTimestamp(new Date())}
                      </div>
                    )}
                  </div>

                  <Button onClick={handleDownloadReports} disabled={!isFormValid} className="w-full h-12 text-lg font-black rounded-xl">
                    <Download className="mr-2 h-5 w-5" /> {uploadedFile ? "تعديل وتحميل" : "تحميل التقرير"}
                  </Button>
                </CardFooter>
              </Card>
            </div>

            <div className="lg:col-span-8">
              <Card className="border-none shadow-xl overflow-hidden rounded-3xl bg-[#fdfdf3] border border-[#e6e6c8] h-full">
                <CardHeader className="bg-[#e9e9d1] border-b border-[#d1d1b5] p-4 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-black text-[#6d6d45] flex items-center gap-2 uppercase tracking-tighter">
                    <Activity className="h-4 w-4" /> Technical Insights
                  </CardTitle>
                  {uploadedFile && (
                    <Badge variant="outline" className="bg-[#6d6d45] text-white border-none text-[10px]">
                      [MESURES] FROM: {uploadedFile.name}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="p-4 space-y-6 text-[11px] font-medium text-[#5c5c3d]">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-20 text-[#b5b58c]">
                      <Gauge className="h-12 w-12 mb-2 opacity-20" />
                      <p className="font-bold">يرجى رفع ملف لاستخراج المعطيات الفنية</p>
                    </div>
                  ) : (
                    <div className="space-y-6 animate-in fade-in duration-500">
                      <div className="space-y-2">
                        <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45] flex justify-between">
                          <span>Opacimètre</span>
                          <span className="text-[9px] opacity-50">Cat. O</span>
                        </p>
                        <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
                          <div className="flex items-center gap-1"><span>1er</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0533'] || '-'}</span></div>
                          <div className="flex items-center gap-1"><span>2ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0534'] || '-'}</span></div>
                          <div className="flex items-center gap-1"><span>3ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0535'] || '-'}</span></div>
                          <div className="flex items-center gap-1"><span>4ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0536'] || '-'}</span></div>
                          <div className="flex items-center gap-1"><span>5ème</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0537'] || '-'}</span></div>
                          <div className="flex items-center gap-1 col-span-2"><span>Moyenne m-1</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0538'] || '-'}</span></div>
                          <div className="flex items-center gap-1"><span>K</span> <span className="bg-white border px-1 min-w-[30px]">{parsedData['0539'] || '-'}</span></div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45] flex justify-between">
                          <span>Frein de service & Stationnement</span>
                          <span className="text-[9px] opacity-50">Cat. F</span>
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63]">Forces verticales</div>
                            <div className="flex justify-between"><span>AV</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0422'] || '-'}</span> <span>AR</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0425'] || '-'}</span></div>
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63] mt-2">Forces DaN</div>
                            <div className="flex justify-between"><span>AVG</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0430'] || '-'}</span> <span>AVD</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0432'] || '-'}</span></div>
                            <div className="flex justify-between"><span>ARG</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0431'] || '-'}</span> <span>ARD</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0433'] || '-'}</span></div>
                          </div>
                          <div className="space-y-3">
                            <div>
                              <p className="text-[9px] font-bold text-[#8e8e63] mb-1">Efficacité Stationnement (%)</p>
                              <div className="bg-white border px-2 py-0.5 text-center font-black text-xs">{parsedData['0426'] || '-'}</div>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-[#8e8e63] mb-1">Ripage (Cat. R)</p>
                              <div className="bg-white border px-2 py-0.5 text-center">{parsedData['0401'] || '-'} m/km</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45] flex justify-between">
                          <span>Suspension</span>
                          <span className="text-[9px] opacity-50">Cat. S</span>
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63]">Efficacité (%)</div>
                            <div className="flex justify-between"><span>AVG</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0410'] || '-'}</span> <span>AVD</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0413'] || '-'}</span></div>
                            <div className="flex justify-between"><span>ARG</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0411'] || '-'}</span> <span>ARD</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0414'] || '-'}</span></div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63]">Dissymétrie (%)</div>
                            <div className="flex justify-between"><span>Essieu AV</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0412'] || '-'}</span></div>
                            <div className="flex justify-between"><span>Essieu AR</span> <span className="bg-white border px-1 min-w-[40px] text-center">{parsedData['0415'] || '-'}</span></div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45] flex justify-between">
                          <span>Rabattement feux de croisement</span>
                          <span className="text-[9px] opacity-50">Cat. P</span>
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63]">OG (%) [0491]</div>
                            <div className="bg-white border px-2 py-1 text-center font-bold text-sm">{parsedData['0491'] || '-'}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between font-bold text-[9px] text-[#8e8e63]">OD (%) [0493]</div>
                            <div className="bg-white border px-2 py-1 text-center font-bold text-sm">{parsedData['0493'] || '-'}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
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

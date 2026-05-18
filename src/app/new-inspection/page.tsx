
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
  Clock,
  Edit3
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile, formatTechnicalTimestamp, formatCRCTimestamp } from "@/lib/file-generator"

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
  const [editedData, setEditedData] = useState<Record<string, string>>({})
  const [library, setLibrary] = useState<any>({ PL: {}, VL1: {}, VL2: {} })

  // استخراج البيانات التقنية من الملف
  const parsedData = useMemo(() => {
    if (!uploadedFile) return null;
    const content = uploadedFile.content;
    const data: Record<string, string> = {};
    const lines = content.split(/\r?\n/);
    let currentSection = "";

    lines.forEach(line => {
      const cleanLine = line.trim();
      if (!cleanLine) return;
      
      const sectionMatch = cleanLine.match(/^\[(.*)\]$/);
      if (sectionMatch) {
        currentSection = sectionMatch[1].trim().toUpperCase();
        return;
      }

      if (cleanLine.includes('=')) {
        const [key, ...valueParts] = cleanLine.split('=');
        const value = valueParts.join('=');
        if (key) {
          // تخزين المفتاح مع اسم القسم لضمان عدم التداخل
          data[`${currentSection}_${key.trim()}`] = value.trim();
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

  useEffect(() => {
    if (mounted && formData.useCurrentTime) {
      setFormData(prev => ({ ...prev, customTimestamp: formatTechnicalTimestamp(new Date()) }))
    }
  }, [mounted, formData.useCurrentTime])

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
    setEditedData({})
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
        setEditedData({}) // تصغير التعديلات السابقة عند رفع ملف جديد
        toast({
          title: "تم رفع الملف",
          description: "تم استخراج المعطيات الفنية بنجاح.",
        })
      }
      reader.readAsText(file)
    }
  }

  const handleRemoveFile = () => {
    setUploadedFile(null)
    setEditedData({})
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleEditValue = (key: string, value: string) => {
    setEditedData(prev => ({ ...prev, [key]: value }))
  }

  const handleDownloadReports = () => {
    const techTimestamp = formData.useCurrentTime ? formatTechnicalTimestamp(new Date()) : formData.customTimestamp
    const crcTimestamp = formatCRCTimestamp(techTimestamp)
    let finalContent = ""
    let fileName = ""
    const category = formData.category

    if (uploadedFile) {
      let content = uploadedFile.content
      const lines = content.split(/\r?\n/);
      let currentSection = "";

      const updatedLines = lines.map(line => {
        const cleanLine = line.trim();
        if (!cleanLine) return line;

        const sectionMatch = cleanLine.match(/^\[(.*)\]$/);
        if (sectionMatch) {
          currentSection = sectionMatch[1].trim().toUpperCase();
          return line;
        }

        if (cleanLine.includes('=')) {
          const [key, val] = cleanLine.split('=');
          const k = key.trim();

          // 1. استبدال رقم الماتيريال والـ CRC
          if (k === '0320') {
            return currentSection === 'CRC' ? `0320=${formData.crcNumber}` : `0320=${formData.materialNumber}.${category}`;
          }

          // 2. معالجة التوقيت بناءً على الصنف والقسم
          if (category === 'P' && k === '0494') {
            return currentSection === 'CRC' ? `0494=${crcTimestamp}` : `0494=${techTimestamp}`;
          }
          if (category === 'R' && k === '0403') {
            return currentSection === 'CRC' ? `0403=${crcTimestamp}` : `0403=${techTimestamp}`;
          }
          if (category === 'F' && ['1106', '1206', '1135', '1235', '1258', '1007'].includes(k)) {
            return currentSection === 'CRC' ? `${k}=${crcTimestamp}` : `${k}=${techTimestamp}`;
          }

          // 3. تطبيق التعديلات اليدوية من الواجهة (الصنف P)
          const editKey = `${currentSection}_${k}`;
          if (editedData[editKey]) {
            return `${k}=${editedData[editKey]}`;
          }
        }
        return line;
      });

      finalContent = updatedLines.join('\n');
      fileName = uploadedFile.name;
    } else {
      // توليد ملف تجريبي في حال عدم وجود ملف مرفوع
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
    <div className="flex min-h-screen bg-slate-50 w-full">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto w-full">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1 flex items-center justify-between">
            <h1 className="text-xl font-bold text-primary">Technical Report Forge</h1>
            <Button variant="ghost" size="sm" onClick={handleResetForm} className="text-slate-400 hover:text-primary gap-2 font-bold">
              <RotateCcw className="h-4 w-4" /> إعادة تعيين
            </Button>
          </div>
        </header>

        <main className="p-6 w-full max-w-none space-y-8">
          <div className="text-center w-full pt-4">
            <div className="bg-primary p-4 rounded-2xl inline-block mb-4 shadow-xl">
              <Car className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tighter">Technical Inspection Studio</h1>
            <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block text-sm">
              PROTOCOL: {protocol}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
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
                        <span className="text-xs font-bold text-slate-700">وقت التقرير الفني</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 font-bold">الوقت الحالي</span>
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

                  <Button onClick={handleDownloadReports} disabled={!isFormValid} className="w-full h-12 text-lg font-black rounded-xl shadow-lg">
                    <Download className="mr-2 h-5 w-5" /> {uploadedFile ? "تعديل وتحميل التقرير" : "تحميل التقرير"}
                  </Button>
                </CardFooter>
              </Card>
            </div>

            <div className="lg:col-span-8">
              <Card className="border-none shadow-xl overflow-hidden rounded-3xl bg-[#fdfdf3] border border-[#e6e6c8] min-h-[600px] w-full">
                <CardHeader className="bg-[#e9e9d1] border-b border-[#d1d1b5] p-4 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-black text-[#6d6d45] flex items-center gap-2 uppercase tracking-tighter">
                    <Activity className="h-4 w-4" /> Technical Insights & Editing
                  </CardTitle>
                  {uploadedFile && (
                    <Badge variant="outline" className="bg-[#6d6d45] text-white border-none text-[10px]">
                      LIVE EDITOR: {uploadedFile.name}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="p-6 space-y-8 text-[11px] font-medium text-[#5c5c3d]">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-40 text-[#b5b58c]">
                      <Gauge className="h-16 w-16 mb-4 opacity-20" />
                      <p className="font-bold text-lg">يرجى رفع ملف لاستخراج المعطيات الفنية وتعديلها</p>
                    </div>
                  ) : (
                    <div className="space-y-10 animate-in fade-in duration-500">
                      {/* Section P - Editable */}
                      <div className="bg-white/50 p-6 rounded-2xl border border-[#e6e6c8] space-y-4">
                        <p className="font-black border-b border-[#e6e6c8] pb-2 text-[#6d6d45] flex justify-between items-center">
                          <span className="flex items-center gap-2"><Edit3 className="h-4 w-4" /> Rabattement (P) - OG / OD Editor</span>
                          <span className="text-[10px] bg-[#6d6d45] text-white px-2 py-0.5 rounded">EDITABLE</span>
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <Label className="text-[10px] font-bold text-[#8e8e63]">OG (%) [0491]</Label>
                            <div className="flex gap-2">
                              <Input 
                                value={editedData['MESURES_0491'] ?? parsedData['MESURES_0491'] ?? '-'} 
                                onChange={(e) => handleEditValue('MESURES_0491', e.target.value)}
                                className="h-10 font-bold text-lg text-center bg-white border-[#d1d1b5]"
                              />
                              <div className="flex flex-col gap-1 w-24">
                                <Label className="text-[8px] text-center opacity-50 uppercase">CRC Code</Label>
                                <Input 
                                  value={editedData['CRC_0491'] ?? parsedData['CRC_0491'] ?? '-'} 
                                  onChange={(e) => handleEditValue('CRC_0491', e.target.value)}
                                  className="h-7 text-[10px] text-center bg-slate-50 font-mono"
                                />
                              </div>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <Label className="text-[10px] font-bold text-[#8e8e63]">OD (%) [0493]</Label>
                            <div className="flex gap-2">
                              <Input 
                                value={editedData['MESURES_0493'] ?? parsedData['MESURES_0493'] ?? '-'} 
                                onChange={(e) => handleEditValue('MESURES_0493', e.target.value)}
                                className="h-10 font-bold text-lg text-center bg-white border-[#d1d1b5]"
                              />
                              <div className="flex flex-col gap-1 w-24">
                                <Label className="text-[8px] text-center opacity-50 uppercase">CRC Code</Label>
                                <Input 
                                  value={editedData['CRC_0493'] ?? parsedData['CRC_0493'] ?? '-'} 
                                  onChange={(e) => handleEditValue('CRC_0493', e.target.value)}
                                  className="h-7 text-[10px] text-center bg-slate-50 font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Other sections (Read-only for now or semi-editable) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         {/* Opacimetre */}
                         <div className="space-y-2">
                            <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Opacimètre (O)</p>
                            <div className="grid grid-cols-4 gap-2">
                              {['0533', '0534', '0535', '0536', '0537', '0538', '0539'].map(k => (
                                <div key={k} className="flex flex-col">
                                  <span className="text-[8px] opacity-60">{k}</span>
                                  <span className="bg-white border border-[#d1d1b5] px-1 py-1 text-center font-bold">{parsedData[`MESURES_${k}`] || '-'}</span>
                                </div>
                              ))}
                            </div>
                         </div>

                         {/* Ripage */}
                         <div className="space-y-2">
                            <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Ripage (R)</p>
                            <div className="flex items-center gap-4">
                              <div className="flex-1">
                                <span className="text-[8px] opacity-60">0401 (m/km)</span>
                                <div className="bg-white border border-[#d1d1b5] py-2 text-center font-black text-lg">{parsedData['MESURES_0401'] || '-'}</div>
                              </div>
                              <div className="flex-1">
                                <span className="text-[8px] opacity-60">0403 (Time)</span>
                                <div className="bg-slate-50 border border-[#d1d1b5] py-2 text-center text-[10px] font-mono truncate px-1">
                                  {parsedData['MESURES_0403'] || '-'}
                                </div>
                              </div>
                            </div>
                         </div>
                      </div>

                      <div className="space-y-4">
                        <p className="font-black border-b border-[#e6e6c8] pb-1 text-[#6d6d45]">Freinage & Suspension (F/S)</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                           <div className="space-y-2">
                              <p className="text-[9px] font-bold opacity-50">Vertical Forces (AV/AR)</p>
                              <div className="flex gap-2">
                                <div className="flex-1 bg-white border p-1 text-center">AV: {parsedData['MESURES_0422'] || '-'}</div>
                                <div className="flex-1 bg-white border p-1 text-center">AR: {parsedData['MESURES_0425'] || '-'}</div>
                              </div>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-bold opacity-50">Efficiency %</p>
                              <div className="bg-[#6d6d45] text-white p-2 rounded-lg text-center font-black text-xl">
                                {parsedData['MESURES_0426'] || '-'} %
                              </div>
                           </div>
                           <div className="space-y-2">
                              <p className="text-[9px] font-bold opacity-50">Suspension Dissymétrie</p>
                              <div className="flex flex-col gap-1">
                                <div className="bg-white border p-1 flex justify-between"><span>AV:</span> <span>{parsedData['MESURES_0412'] || '-'}%</span></div>
                                <div className="bg-white border p-1 flex justify-between"><span>AR:</span> <span>{parsedData['MESURES_0415'] || '-'}%</span></div>
                              </div>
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
    <Suspense fallback={<div className="p-6 flex justify-center w-full"><Loader2 className="animate-spin text-primary" /></div>}>
      <InspectionForm />
    </Suspense>
  )
}


"use client"

import { useState, useEffect, Suspense, useRef, useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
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
  RotateCcw,
  Activity,
  Gauge,
  Clock,
  Edit3,
  ArrowRightLeft,
  ChevronRight,
  Save,
  Cpu,
  History,
  AlertTriangle
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { downloadFile, formatTechnicalTimestamp, formatCRCTimestamp } from "@/lib/file-generator"

function InspectionForm() {
  const { toast } = useToast()
  const searchParams = useSearchParams()
  const protocol = searchParams.get("protocol") || "VL1"
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [mounted, setMounted] = useState(false)
  const [liveTimestamp, setLiveTimestamp] = useState("")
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

  useEffect(() => {
    setMounted(true)
  }, [])

  // Library Management - Load Data
  useEffect(() => {
    if (!mounted || !formData.category) return;
    
    const library = JSON.parse(localStorage.getItem('tech_forge_library_v5') || '{"PL":{},"VL1":{},"VL2":{}}');
    const savedData = library[protocol]?.[formData.category];
    
    if (savedData) {
      setFormData(prev => ({
        ...prev,
        materialNumber: savedData.materialNumber || "",
        crcNumber: savedData.crcNumber || ""
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        materialNumber: "",
        crcNumber: ""
      }));
    }
  }, [mounted, formData.category, protocol]);

  // AUTO-SAVE Identifiers
  useEffect(() => {
    if (!mounted || !formData.category || !formData.materialNumber || !formData.crcNumber) return;

    const saveTimeout = setTimeout(() => {
      const library = JSON.parse(localStorage.getItem('tech_forge_library_v5') || '{"PL":{},"VL1":{},"VL2":{}}');
      if (!library[protocol]) library[protocol] = {};
      
      library[protocol][formData.category] = {
        materialNumber: formData.materialNumber,
        crcNumber: formData.crcNumber
      };

      localStorage.setItem('tech_forge_library_v5', JSON.stringify(library));
    }, 1000); // Save after 1 second of inactivity

    return () => clearTimeout(saveTimeout);
  }, [formData.materialNumber, formData.crcNumber, formData.category, protocol, mounted]);

  const handleSaveToLibrary = () => {
    if (!formData.category) {
      toast({ variant: "destructive", title: "خطأ", description: "يرجى اختيار التصنيف أولاً" });
      return;
    }

    const library = JSON.parse(localStorage.getItem('tech_forge_library_v5') || '{"PL":{},"VL1":{},"VL2":{}}');
    if (!library[protocol]) library[protocol] = {};
    
    library[protocol][formData.category] = {
      materialNumber: formData.materialNumber,
      crcNumber: formData.crcNumber
    };

    localStorage.setItem('tech_forge_library_v5', JSON.stringify(library));
    toast({
      title: "تم الحفظ",
      description: `تم حفظ بيانات الصنف ${formData.category} بنجاح.`,
    });
  }

  // Live clock sync
  useEffect(() => {
    if (!mounted) return;
    
    if (formData.useCurrentTime) {
      const updateTime = () => {
        const now = new Date();
        const formatted = formatTechnicalTimestamp(now);
        setLiveTimestamp(formatted);
        setFormData(prev => ({ ...prev, customTimestamp: formatted }));
      };
      
      updateTime();
      const interval = setInterval(updateTime, 1000);
      return () => clearInterval(interval);
    }
  }, [mounted, formData.useCurrentTime]);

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
          data[`${currentSection}_${key.trim()}`] = value.trim();
        }
      }
    });
    return data;
  }, [uploadedFile]);

  const activeTimestamp = formData.useCurrentTime ? liveTimestamp : formData.customTimestamp;
  const activeCRCCode = formatCRCTimestamp(activeTimestamp);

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
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        setUploadedFile({ name: file.name, content })
        setEditedData({})
      }
      reader.readAsText(file)
    }
  }

  const handleEditValue = (key: string, value: string) => {
    setEditedData(prev => {
      const newData = { ...prev, [key]: value };
      
      // Auto-CRC calculation for Rabattement (0491/0493)
      if (key === 'MESURES_0491' || key === 'MESURES_0493') {
        const crcKey = key.replace('MESURES', 'CRC');
        const originalValue = parseFloat(parsedData?.[key] || '0');
        const originalCRC = parseInt(parsedData?.[crcKey] || '0');
        const newValue = parseFloat(value);
        
        if (!isNaN(originalValue) && !isNaN(originalCRC) && !isNaN(newValue)) {
          const delta = Math.round((newValue - originalValue) * 10);
          newData[crcKey] = (originalCRC + delta).toString();
        }
      }
      
      return newData;
    });
  }

  const handleDownloadReports = () => {
    const techTimestamp = activeTimestamp;
    const crcTimestamp = activeCRCCode;
    const category = formData.category

    if (!uploadedFile) return;

    const lines = uploadedFile.content.split(/\r?\n/);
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
        const editKey = `${currentSection}_${k}`;

        // Global Material/CRC update
        if (k === '0320') {
          return currentSection === 'CRC' ? `0320=${formData.crcNumber}` : `0320=${formData.materialNumber}.${category}`;
        }

        // P Category: No auto update for 0494
        if (category === 'P' && k === '0494') {
          return line;
        }

        // F Category: Update all 6 session times
        const fTimeLines = ['1106', '1206', '1135', '1235', '1258', '1007'];
        if (category === 'F' && fTimeLines.includes(k)) {
          return currentSection === 'CRC' ? `${k}=${crcTimestamp}` : `${k}=${techTimestamp}`;
        }

        // R Category: Keep 0403 original
        if (category === 'R' && k === '0403') {
          return line;
        }

        // Apply manual edits
        if (editedData[editKey] !== undefined) {
          return `${k}=${editedData[editKey]}`;
        }
      }
      return line;
    });

    downloadFile(uploadedFile.name, updatedLines.join('\n'))
    toast({
      title: "تم التحميل بنجاح",
      description: "تم تصدير الملف. هام: يرجى حذف النسخة السابقة من مجلد التحميلات إذا كانت تحمل نفس الاسم لتجنب تضارب الملفات.",
    })
  }

  const isFormValid = formData.category !== "" && formData.materialNumber !== "" && formData.crcNumber !== ""
  const categories = ['R', 'S', 'F', 'P', 'G', 'O']

  return (
    <div className="flex min-h-screen bg-slate-100 w-full">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto w-full">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-30 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1 flex items-center justify-between">
            <h1 className="text-xl font-black text-primary flex items-center gap-2">
              <Car className="h-6 w-6" />
              TECHNICAL INSPECTION FORGE
            </h1>
            <Button variant="ghost" size="sm" onClick={handleResetForm} className="text-slate-400 hover:text-primary gap-2 font-bold">
              <RotateCcw className="h-4 w-4" /> إعادة تعيين
            </Button>
          </div>
        </header>

        <main className="p-6 w-full max-w-none">
          <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
            
            {/* Left Config Panel */}
            <div className="w-full lg:w-[400px] shrink-0 space-y-6 lg:sticky lg:top-20">
              <Card className="border-none shadow-xl overflow-hidden rounded-2xl bg-white">
                <CardHeader className="bg-slate-900 text-white p-5">
                  <div className="text-sm font-black flex items-center gap-2 uppercase">
                    <Layers className="h-5 w-5 text-accent" />
                    تكوين الملف
                  </div>
                </CardHeader>
                
                <CardContent className="p-5 space-y-6">
                  {/* Category Selection */}
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-500 uppercase">التصنيف المستهدف</Label>
                    <RadioGroup 
                      value={formData.category} 
                      onValueChange={(val) => setFormData({...formData, category: val})}
                      className="grid grid-cols-3 gap-2"
                    >
                      {categories.map((cat) => (
                        <div key={cat} className="relative">
                          <RadioGroupItem value={cat} id={`cat-${cat}`} className="sr-only" />
                          <Label 
                            htmlFor={`cat-${cat}`} 
                            className={`flex items-center justify-center h-10 w-full text-sm font-black rounded-lg border-2 transition-all cursor-pointer ${
                              formData.category === cat 
                              ? 'border-primary bg-primary text-white shadow-md' 
                              : 'border-slate-100 text-slate-400 hover:border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {cat}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  {/* File Upload */}
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black text-slate-500 uppercase">رفع الملف الأصلي</Label>
                    {!uploadedFile ? (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group"
                      >
                        <Upload className="h-6 w-6 text-slate-400 group-hover:text-primary" />
                        <p className="font-bold text-slate-600 text-[10px]">اضغط لرفع الملف</p>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                      </div>
                    ) : (
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <span className="font-bold text-slate-700 text-[10px] truncate" dir="ltr">{uploadedFile.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setUploadedFile(null)} className="h-6 w-6 text-slate-400 hover:text-destructive">
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Identifiers with Auto-Save */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-black text-slate-500 uppercase">Identifiers (حفظ تلقائي)</Label>
                      <Badge variant="outline" className="h-5 text-[8px] bg-green-50 text-green-600 border-green-200">Auto-Sync Enabled</Badge>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="material" className="text-[9px] font-bold text-slate-400 uppercase">Material (0320)</Label>
                        <Input 
                          id="material" 
                          dir="ltr" 
                          placeholder="مثال: 00123"
                          value={formData.materialNumber} 
                          onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} 
                          className="h-9 font-mono text-center text-xs border-slate-200 focus:border-primary" 
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="crc" className="text-[9px] font-bold text-slate-400 uppercase">CRC Number (0320)</Label>
                        <Input 
                          id="crc" 
                          dir="ltr" 
                          placeholder="مثال: 456"
                          value={formData.crcNumber} 
                          onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} 
                          className="h-9 font-mono text-center text-xs border-slate-200 focus:border-primary" 
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-5 bg-slate-50 border-t border-slate-100">
                   <Button onClick={handleDownloadReports} disabled={!isFormValid || !uploadedFile} className="w-full h-11 text-sm font-black rounded-lg shadow-lg">
                    <Download className="mr-2 h-4 w-4" /> تعديل وتحميل الملف
                  </Button>
                </CardFooter>
              </Card>

              {/* Safety Alert */}
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex items-start gap-3 shadow-sm">
                <AlertTriangle className="h-5 w-5 text-blue-500 shrink-0" />
                <p className="text-[11px] font-bold text-blue-900 leading-relaxed">تنبيه: تأكد من إغلاق أو حذف الملف القديم في مجلد التنزيلات قبل التحميل لضمان عدم تغيير اسم الملف الجديد من قبل المتصفح.</p>
              </div>
            </div>

            {/* Right Main Panel */}
            <div className="flex-1 w-full space-y-6 min-w-0">
              
              {/* Dashboard Timing */}
              <Card className="border-none shadow-lg overflow-hidden rounded-2xl bg-slate-900 text-white w-full">
                <CardHeader className="border-b border-white/10 p-5 flex flex-row items-center justify-between">
                  <div className="text-sm font-black flex items-center gap-2 uppercase tracking-tighter">
                    <Clock className="h-5 w-5 text-accent" />
                    Technical Session Timing Dashboard
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 px-4 py-2 rounded-xl border border-white/10">
                    <div className="flex items-center gap-3">
                       <span className="text-[10px] font-black text-white/50 uppercase">Auto Clock</span>
                       <Switch 
                          checked={formData.useCurrentTime} 
                          onCheckedChange={(checked) => setFormData({...formData, useCurrentTime: checked})}
                        />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">Technical Timestamp (MESURES)</Label>
                      <div className="relative">
                        <Input 
                          dir="ltr"
                          value={formData.useCurrentTime ? liveTimestamp : formData.customTimestamp} 
                          onChange={(e) => setFormData({...formData, customTimestamp: e.target.value, useCurrentTime: false})}
                          className="h-16 font-mono text-3xl text-center tracking-[0.2em] bg-white/5 border-white/10 text-white focus:border-accent"
                        />
                        {formData.useCurrentTime && (
                          <Badge className="absolute left-4 top-1/2 -translate-y-1/2 bg-green-500 animate-pulse border-none">LIVE</Badge>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">CRC Encoding Rule (CRC SECTION)</Label>
                      <div className="h-16 flex items-center justify-center bg-accent/10 rounded-xl font-mono text-4xl text-accent tracking-[0.4em] border border-accent/20 shadow-inner" dir="ltr">
                        {activeCRCCode}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Main Technical Editor */}
              <Card className="border-none shadow-xl overflow-hidden rounded-2xl bg-white w-full">
                <CardHeader className="bg-slate-50 border-b border-slate-200 p-5 flex flex-row items-center justify-between">
                  <div className="text-sm font-black text-slate-700 flex items-center gap-2 uppercase">
                    <Activity className="h-5 w-5 text-primary" /> Technical Data Editor
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-black border-primary/20 text-primary h-8 px-4">
                      PROTOCOL {protocol}
                    </Badge>
                    <Badge variant="outline" className="font-black border-accent/20 text-accent h-8 px-4">
                      CATEGORY {formData.category || "NONE"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-6">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-48 text-slate-300">
                      <Gauge className="h-24 w-24 mb-6 opacity-10" />
                      <p className="font-black text-xl">يرجى رفع ملف لبدء التعديل التقني</p>
                      <p className="text-xs font-bold mt-2 opacity-50">Upload a data file to activate the comparison editor</p>
                    </div>
                  ) : (
                    <div className="space-y-10">
                      
                      {/* Header for Comparison */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b-2 border-slate-100 pb-4">
                        <div className="font-black text-primary flex items-center gap-2 text-xs uppercase tracking-widest order-2 md:order-1">
                          <Edit3 className="h-4 w-4" /> Modified Data (المعدلة - يسار)
                        </div>
                        <div className="font-black text-slate-400 flex items-center justify-end gap-2 text-xs uppercase tracking-widest order-1 md:order-2">
                          Original Reference (الأصلية - يمين) <History className="h-4 w-4" />
                        </div>
                      </div>

                      {/* Category P UI */}
                      {formData.category === 'P' && (
                        <div className="space-y-6">
                          {['0491', '0493'].map((line) => (
                            <div key={line} className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start p-6 rounded-2xl border border-slate-50 hover:border-primary/20 hover:bg-slate-50/50 transition-all">
                              {/* Left: Interactive Editor (Modified) */}
                              <div className="space-y-4 order-2 md:order-1">
                                <Badge className="bg-primary text-white font-black px-4 py-1">LINE [{line}] - RABATTEMENT</Badge>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Live Value</Label>
                                    <Input 
                                      dir="ltr"
                                      value={editedData[`MESURES_${line}`] ?? parsedData[`MESURES_${line}`] ?? ''} 
                                      onChange={(e) => handleEditValue(`MESURES_${line}`, e.target.value)}
                                      className="h-14 font-black text-3xl text-center bg-white border-primary shadow-sm focus:ring-primary/20"
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Live CRC</Label>
                                    <Input 
                                      dir="ltr"
                                      value={editedData[`CRC_${line}`] ?? parsedData[`CRC_${line}`] ?? ''} 
                                      onChange={(e) => handleEditValue(`CRC_${line}`, e.target.value)}
                                      className="h-14 text-lg text-center bg-slate-100 border-dashed font-mono"
                                    />
                                  </div>
                                </div>
                              </div>
                              
                              {/* Right: Original View (Original) */}
                              <div className="flex gap-4 justify-end opacity-40 grayscale hover:grayscale-0 transition-all pt-8 md:pt-10 order-1 md:order-2">
                                 <div className="w-32 text-center">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Orig. CRC</Label>
                                    <div className="h-14 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg font-mono text-sm text-slate-500" dir="ltr">
                                      {parsedData[`CRC_${line}`] || '-'}
                                    </div>
                                 </div>
                                 <div className="w-40 text-center">
                                    <Label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Orig. Value</Label>
                                    <div className="h-14 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg font-black text-2xl text-slate-400" dir="ltr">
                                      {parsedData[`MESURES_${line}`] || '-'}
                                    </div>
                                 </div>
                              </div>
                            </div>
                          ))}
                          <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200 flex justify-between items-center opacity-70">
                             <p className="text-xs font-bold text-slate-500">ملاحظة: السطر [0494] لن يتم تحديث وقته تلقائياً لضمان بقاء البيانات الأصلية.</p>
                             <Badge variant="outline" className="font-mono" dir="ltr">{parsedData['MESURES_0494'] || 'N/A'}</Badge>
                          </div>
                        </div>
                      )}

                      {/* Common System Mappings */}
                      <div className="space-y-4 pt-10 border-t border-slate-100">
                         <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 mb-6">
                           <Cpu className="h-4 w-4" /> Global Identifiers & Mapping
                         </h4>
                         <div className="grid grid-cols-1 gap-4">
                           {['0401', '0320'].map((key) => (
                             <div key={key} className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center p-4 rounded-xl border border-slate-50 bg-slate-50/20">
                                <div className="flex items-center gap-6 order-2 md:order-1">
                                  <Badge variant="outline" className="font-mono text-xs w-20 h-10 flex items-center justify-center bg-white">[{key}]</Badge>
                                  <div className="flex-1 bg-white border border-primary/20 rounded-xl p-4 font-mono text-md text-primary font-black shadow-sm flex justify-between items-center" dir="ltr">
                                    <span>{key === '0320' ? `${formData.materialNumber}.${formData.category}` : (editedData[`MESURES_${key}`] ?? parsedData[`MESURES_${key}`] ?? '-')}</span>
                                    <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest ml-4">LIVE</span>
                                  </div>
                                </div>
                                <div className="flex items-center justify-end gap-6 opacity-30 order-1 md:order-2">
                                  <div className="bg-slate-100/50 border border-slate-100 rounded-xl p-4 font-mono text-sm text-slate-500 min-w-[240px] text-right" dir="ltr">
                                    {parsedData[`MESURES_${key}`] || '-'}
                                  </div>
                                  <ArrowRightLeft className="h-5 w-5 text-slate-300 shrink-0" />
                                </div>
                             </div>
                           ))}
                         </div>
                      </div>

                      {/* Special Category Visualizers */}
                      <div className="grid grid-cols-1 gap-6">
                        {formData.category === 'F' && (
                          <div className="bg-slate-900 text-white p-8 rounded-3xl space-y-6 shadow-2xl border-l-8 border-accent">
                            <div className="flex items-center gap-3">
                               <div className="h-3 w-3 bg-accent rounded-full animate-pulse" />
                               <p className="text-sm font-black uppercase tracking-widest text-accent">F-Protocol Synchronization Matrix</p>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                              {['1106', '1206', '1135', '1235', '1258', '1007'].map(k => (
                                <div key={k} className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col items-center gap-2">
                                  <span className="font-black text-xs text-white/30 uppercase">LINE {k}</span>
                                  <Badge variant="outline" className="text-[9px] font-black text-accent border-accent/20">AUTO TIME</Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {formData.category === 'R' && (
                          <div className="bg-amber-50 border border-amber-200 p-6 rounded-3xl flex items-center gap-6">
                             <div className="bg-amber-500 p-4 rounded-2xl shadow-lg">
                                <History className="h-6 w-6 text-white" />
                             </div>
                             <div>
                                <p className="text-sm font-black text-amber-900 uppercase tracking-tight mb-1">R-Category Restriction Active</p>
                                <p className="text-xs text-amber-700 font-bold opacity-80">تم استثناء السطر 0403 من التحديث التلقائي للوقت للحفاظ على بيانات الجهاز الأصلية.</p>
                             </div>
                          </div>
                        )}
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
    <Suspense fallback={<div className="p-12 flex flex-col items-center justify-center w-full min-h-screen bg-slate-50"><Loader2 className="animate-spin text-primary h-12 w-12 mb-4" /><p className="font-black text-slate-400">Loading Technical Forge Environment...</p></div>}>
      <InspectionForm />
    </Suspense>
  )
}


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
  History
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

  // Library Management
  useEffect(() => {
    if (!mounted || !formData.category) return;
    
    const library = JSON.parse(localStorage.getItem('tech_forge_library_v4') || '{"PL":{},"VL1":{},"VL2":{}}');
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

  const handleSaveToLibrary = () => {
    if (!formData.category) {
      toast({ variant: "destructive", title: "خطأ", description: "يرجى اختيار التصنيف أولاً" });
      return;
    }

    const library = JSON.parse(localStorage.getItem('tech_forge_library_v4') || '{"PL":{},"VL1":{},"VL2":{}}');
    if (!library[protocol]) library[protocol] = {};
    
    library[protocol][formData.category] = {
      materialNumber: formData.materialNumber,
      crcNumber: formData.crcNumber
    };

    localStorage.setItem('tech_forge_library_v4', JSON.stringify(library));
    toast({
      title: "تم الحفظ",
      description: `تم حفظ بيانات الصنف ${formData.category} لبروتوكول ${protocol} بنجاح.`,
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
      
      // Auto-update CRC Code for P category Rabattement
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

        if (k === '0320') {
          return currentSection === 'CRC' ? `0320=${formData.crcNumber}` : `0320=${formData.materialNumber}.${category}`;
        }

        if (category === 'P') {
          if (k === '0494') {
            return currentSection === 'CRC' ? `0494=${crcTimestamp}` : `0494=${techTimestamp}`;
          }
          if (editedData[editKey] !== undefined) {
            return `${k}=${editedData[editKey]}`;
          }
        }

        const fTimeLines = ['1106', '1206', '1135', '1235', '1258', '1007'];
        if (category === 'F' && fTimeLines.includes(k)) {
          return currentSection === 'CRC' ? `${k}=${crcTimestamp}` : `${k}=${techTimestamp}`;
        }

        // R category exclusion for 0403 as requested
        if (category === 'R' && (k === '0403')) {
          return line;
        }

        if (editedData[editKey] !== undefined) {
          return `${k}=${editedData[editKey]}`;
        }
      }
      return line;
    });

    downloadFile(uploadedFile.name, updatedLines.join('\n'))
    toast({
      title: "تم التحميل بنجاح",
      description: `تم تصدير ملف الصنف ${category} بتوقيت ${techTimestamp}.`,
    })
  }

  const isFormValid = formData.category !== "" && formData.materialNumber !== "" && formData.crcNumber !== ""
  const categories = ['R', 'S', 'F', 'P', 'G', 'O']

  return (
    <div className="flex min-h-screen bg-slate-100 w-full">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto w-full">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-20 shadow-sm">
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

        <main className="p-6 w-full max-w-none space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
            
            {/* Left Column: Input Controls */}
            <div className="lg:col-span-3 space-y-6">
              <Card className="border-none shadow-xl overflow-hidden rounded-2xl bg-white sticky top-20">
                <CardHeader className="bg-slate-900 text-white p-5">
                  <div className="text-md font-black flex items-center gap-2 uppercase">
                    <Layers className="h-5 w-5 text-accent" />
                    تكوين الملف
                  </div>
                </CardHeader>
                
                <CardContent className="p-5 space-y-6">
                  {/* Category Selection */}
                  <div className="space-y-3">
                    <Label className="text-xs font-black text-slate-500 uppercase">التصنيف المستهدف</Label>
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
                            className={`flex items-center justify-center h-10 w-full text-md font-black rounded-lg border-2 transition-all cursor-pointer ${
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
                    <Label className="text-xs font-black text-slate-500 uppercase">رفع الملف الأصلي</Label>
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
                          <span className="font-bold text-slate-700 text-[10px] truncate">{uploadedFile.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setUploadedFile(null)} className="h-6 w-6 text-slate-400 hover:text-destructive">
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Library Data */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-black text-slate-500 uppercase">Library Identifiers</Label>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleSaveToLibrary}
                        disabled={!formData.category}
                        className="h-7 text-[9px] gap-1 font-black border-primary text-primary hover:bg-primary hover:text-white"
                      >
                        <Save className="h-3 w-3" /> حفظ للمكتبة
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="material" className="text-[9px] font-bold text-slate-400 uppercase">Material (0320)</Label>
                        <Input id="material" value={formData.materialNumber} onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} className="h-9 font-mono text-center text-xs" />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="crc" className="text-[9px] font-bold text-slate-400 uppercase">CRC Number (0320)</Label>
                        <Input id="crc" value={formData.crcNumber} onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} className="h-9 font-mono text-center text-xs" />
                      </div>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-5 bg-slate-50 border-t border-slate-100">
                   <Button onClick={handleDownloadReports} disabled={!isFormValid || !uploadedFile} className="w-full h-11 text-md font-black rounded-lg shadow-lg">
                    <Download className="mr-2 h-4 w-4" /> تعديل وتحميل الملف
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Right Column: Live Editor */}
            <div className="lg:col-span-9 space-y-6">
              
              {/* Timing Dashboard */}
              <Card className="border-none shadow-lg overflow-hidden rounded-2xl bg-slate-900 text-white">
                <CardHeader className="border-b border-white/10 p-4 flex flex-row items-center justify-between">
                  <div className="text-sm font-black flex items-center gap-2 uppercase tracking-tighter">
                    <Clock className="h-5 w-5 text-accent" />
                    Global Session Timing Controls
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 p-2 rounded-xl border border-white/10">
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] font-black text-white/50 uppercase">Auto Sync</span>
                       <Switch 
                          checked={formData.useCurrentTime} 
                          onCheckedChange={(checked) => setFormData({...formData, useCurrentTime: checked})}
                        />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-white/40 uppercase tracking-widest">Full Technical Timestamp (MESURES)</Label>
                    <div className="relative">
                      <Input 
                        value={formData.useCurrentTime ? liveTimestamp : formData.customTimestamp} 
                        onChange={(e) => setFormData({...formData, customTimestamp: e.target.value, useCurrentTime: false})}
                        className="h-14 font-mono text-3xl text-center tracking-[0.2em] bg-white/5 border-white/10 text-white focus:border-accent"
                      />
                      {formData.useCurrentTime && (
                        <Badge className="absolute left-3 top-1/2 -translate-y-1/2 bg-green-500 animate-pulse">LIVE</Badge>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-white/40 uppercase tracking-widest">CRC Rule Encoding (CRC SECTION)</Label>
                    <div className="h-14 flex items-center justify-center bg-accent/10 rounded-xl font-mono text-4xl text-accent tracking-[0.4em] border border-accent/20 shadow-inner">
                      {activeCRCCode}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Main Editor Card */}
              <Card className="border-none shadow-xl overflow-hidden rounded-2xl bg-white min-h-[600px]">
                <CardHeader className="bg-slate-50 border-b border-slate-200 p-4 flex flex-row items-center justify-between">
                  <div className="text-sm font-black text-slate-700 flex items-center gap-2 uppercase">
                    <Activity className="h-4 w-4" /> Live Technical Data Editor
                  </div>
                  <Badge variant="outline" className="font-bold border-primary/20 text-primary">
                    CATEGORY {formData.category || "NONE"}
                  </Badge>
                </CardHeader>

                <CardContent className="p-6">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-40 text-slate-300">
                      <Gauge className="h-20 w-20 mb-4 opacity-10" />
                      <p className="font-black text-lg">يرجى رفع ملف لبدء التعديل التقني</p>
                    </div>
                  ) : (
                    <div className="space-y-10">
                      
                      {/* Section Headers */}
                      <div className="grid grid-cols-2 gap-8 border-b-2 border-slate-100 pb-3">
                        <div className="font-black text-primary flex items-center gap-2 text-xs uppercase tracking-widest">
                          <Edit3 className="h-4 w-4" /> Modified (المعدلة)
                        </div>
                        <div className="font-black text-slate-400 flex items-center justify-end gap-2 text-xs uppercase tracking-widest">
                          Original (الأصلية) <History className="h-4 w-4" />
                        </div>
                      </div>

                      {/* P Category Specific Fields */}
                      {formData.category === 'P' && (
                        <div className="space-y-8">
                          {['0491', '0493'].map((line) => (
                            <div key={line} className="space-y-3 p-4 rounded-xl border border-slate-50 hover:border-primary/10 hover:bg-primary/5 transition-all">
                              <Badge className="bg-slate-200 text-slate-700 font-black px-4">LINE [{line}] - RABATTEMENT {line === '0491' ? 'OG' : 'OD'}</Badge>
                              <div className="grid grid-cols-2 gap-8 items-center">
                                {/* Modified Left */}
                                <div className="flex gap-4">
                                  <div className="flex-1">
                                    <Label className="text-[9px] font-black text-primary uppercase block mb-1">Value</Label>
                                    <Input 
                                      value={editedData[`MESURES_${line}`] ?? parsedData[`MESURES_${line}`] ?? ''} 
                                      onChange={(e) => handleEditValue(`MESURES_${line}`, e.target.value)}
                                      className="h-16 font-black text-3xl text-center bg-white border-primary shadow-lg"
                                    />
                                  </div>
                                  <div className="w-40">
                                    <Label className="text-[9px] font-black text-slate-400 uppercase block mb-1">CRC CODE</Label>
                                    <Input 
                                      value={editedData[`CRC_${line}`] ?? parsedData[`CRC_${line}`] ?? ''} 
                                      onChange={(e) => handleEditValue(`CRC_${line}`, e.target.value)}
                                      className="h-16 text-md text-center bg-slate-100 border-dashed"
                                    />
                                  </div>
                                </div>
                                {/* Original Right */}
                                <div className="flex gap-4 justify-end opacity-40 grayscale hover:grayscale-0 transition-all">
                                   <div className="w-32 text-center">
                                      <Label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Orig. CRC</Label>
                                      <div className="h-16 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg font-mono text-sm text-slate-500">
                                        {parsedData[`CRC_${line}`] || '-'}
                                      </div>
                                   </div>
                                   <div className="w-40 text-center">
                                      <Label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Orig. Value</Label>
                                      <div className="h-16 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg font-black text-2xl text-slate-400">
                                        {parsedData[`MESURES_${line}`] || '-'}
                                      </div>
                                   </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Common Identifiers Mapping */}
                      <div className="space-y-6 pt-6 border-t border-slate-100">
                         <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                           <Cpu className="h-3 w-3" /> System Identifiers & Global Mapping
                         </h4>
                         <div className="grid grid-cols-1 gap-4">
                           {['0401', '0320'].map((key) => (
                             <div key={key} className="grid grid-cols-2 gap-8 items-center p-3 rounded-lg border border-slate-50">
                                <div className="flex items-center gap-4">
                                  <Badge variant="outline" className="font-mono text-xs w-16 h-8 flex items-center justify-center">[{key}]</Badge>
                                  <div className="flex-1 bg-white border border-primary/20 rounded-lg p-3 font-mono text-sm text-primary font-black shadow-sm">
                                    {key === '0320' ? `${formData.materialNumber}.${formData.category}` : (editedData[`MESURES_${key}`] ?? parsedData[`MESURES_${key}`] ?? '-')}
                                  </div>
                                </div>
                                <div className="flex items-center justify-end gap-4 opacity-30">
                                  <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 font-mono text-xs text-slate-500 min-w-[200px] text-right">
                                    {parsedData[`MESURES_${key}`] || '-'}
                                  </div>
                                  <ArrowRightLeft className="h-4 w-4 text-slate-300" />
                                </div>
                             </div>
                           ))}
                         </div>
                      </div>

                      {/* F Category Session Summary */}
                      {formData.category === 'F' && (
                        <div className="bg-slate-900 text-white p-6 rounded-2xl space-y-4">
                          <div className="flex items-center gap-2">
                             <div className="h-2 w-2 bg-accent rounded-full animate-pulse" />
                             <p className="text-[11px] font-black uppercase tracking-widest text-accent">F Session Sync Map (6 Line Update)</p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {['1106', '1206', '1135', '1235', '1258', '1007'].map(k => (
                              <div key={k} className="bg-white/5 p-3 rounded-lg border border-white/10 flex justify-between items-center">
                                <span className="font-bold text-[10px] text-white/40">LINE {k}</span>
                                <div className="flex items-center gap-2">
                                   <span className="text-[9px] font-black text-accent">SYNC READY</span>
                                   <ChevronRight className="h-3 w-3 text-accent" />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* R Category Notice */}
                      {formData.category === 'R' && (
                        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-center gap-4">
                           <div className="bg-amber-500 p-2 rounded-lg">
                              <History className="h-5 w-5 text-white" />
                           </div>
                           <div>
                              <p className="text-[11px] font-black text-amber-900 uppercase">R Category Restriction</p>
                              <p className="text-[10px] text-amber-700 font-bold">يتم استثناء السطر 0403 من التحديث التلقائي للتوقيت بناءً على طلبكم الفني.</p>
                           </div>
                        </div>
                      )}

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

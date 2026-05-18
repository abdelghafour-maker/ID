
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
  Save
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

  // Library Management: Load saved values for specific protocol + category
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

  // Live clock and automatic timestamp sync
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
      
      // Auto-update CRC Code for Rabattement P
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

        // 1. Material & CRC replacement
        if (k === '0320') {
          return currentSection === 'CRC' ? `0320=${formData.crcNumber}` : `0320=${formData.materialNumber}.${category}`;
        }

        // 2. Category P logic (0494 Time update)
        if (category === 'P') {
          if (k === '0494') {
            return currentSection === 'CRC' ? `0494=${crcTimestamp}` : `0494=${techTimestamp}`;
          }
          if (editedData[editKey] !== undefined) {
            return `${k}=${editedData[editKey]}`;
          }
        }

        // 3. Category F logic (Times update)
        const fTimeLines = ['1106', '1206', '1135', '1235', '1258', '1007'];
        if (category === 'F' && fTimeLines.includes(k)) {
          return currentSection === 'CRC' ? `${k}=${crcTimestamp}` : `${k}=${techTimestamp}`;
        }

        // 4. Category R logic (0403 is EXCLUDED from auto-update as requested)
        if (category === 'R' && (k === '0403')) {
          return line; // No change to 0403
        }

        // General edits from UI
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

        <main className="p-6 w-full max-w-none space-y-6">
          <div className="text-center w-full py-4">
            <div className="bg-primary p-4 rounded-2xl inline-block mb-4 shadow-xl">
              <Car className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tighter">Technical Inspection Studio</h1>
            <div className="bg-primary/10 text-primary px-6 py-2 rounded-full font-black inline-block text-sm">
              PROTOCOL: {protocol}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
            {/* Left Panel: Basic Configuration */}
            <div className="lg:col-span-3 space-y-6">
              <Card className="border-none shadow-2xl overflow-hidden rounded-3xl bg-white">
                <CardHeader className="bg-slate-900 text-white p-6">
                  <div className="text-lg font-bold flex items-center gap-2">
                    <Layers className="h-6 w-6 text-accent" />
                    إعدادات الملف
                  </div>
                </CardHeader>
                
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4">
                    <Label className="flex items-center gap-2 text-md font-bold text-slate-700">التصنيف المستهدف</Label>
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
                    <Label className="flex items-center gap-2 text-md font-bold text-slate-700">رفع الملف الأصلي</Label>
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
                        <Button variant="ghost" size="icon" onClick={() => setUploadedFile(null)} className="h-8 w-8 text-slate-400 hover:text-destructive">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-bold text-slate-700">المتيريال و الـ CRC</Label>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleSaveToLibrary}
                        disabled={!formData.category}
                        className="h-7 text-[10px] gap-1 font-bold border-primary text-primary hover:bg-primary/5"
                      >
                        <Save className="h-3 w-3" /> حفظ للمكتبة
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="material" className="text-[10px] font-bold text-slate-400 uppercase">Material Number</Label>
                      <Input id="material" value={formData.materialNumber} onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} className="h-10 font-mono text-center" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="crc" className="text-[10px] font-bold text-slate-400 uppercase">CRC Number</Label>
                      <Input id="crc" value={formData.crcNumber} onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} className="h-10 font-mono text-center" />
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-6 bg-slate-50 border-t border-slate-100">
                   <Button onClick={handleDownloadReports} disabled={!isFormValid || !uploadedFile} className="w-full h-12 text-lg font-black rounded-xl shadow-lg">
                    <Download className="mr-2 h-5 w-5" /> تعديل وتحميل الملف
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Right Panel: Extended Technical Insights & Live Editor */}
            <div className="lg:col-span-9 w-full">
              <Card className="border-none shadow-xl overflow-hidden rounded-3xl bg-[#fdfdf3] border border-[#e6e6c8] min-h-[700px] w-full">
                <CardHeader className="bg-[#e9e9d1] border-b border-[#d1d1b5] p-4 flex flex-row items-center justify-between">
                  <div className="text-sm font-black text-[#6d6d45] flex items-center gap-2 uppercase tracking-tighter">
                    <Activity className="h-4 w-4" /> Technical Insights & Live Editor
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="bg-white/50 border-[#d1d1b5] text-[#6d6d45] font-bold">
                      SIDE-BY-SIDE SYNC
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-8">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-40 text-[#b5b58c]">
                      <Gauge className="h-16 w-16 mb-4 opacity-20" />
                      <p className="font-bold text-lg">يرجى رفع ملف لبدء التعديل التقني المباشر</p>
                    </div>
                  ) : (
                    <div className="space-y-10 animate-in fade-in duration-500">
                      
                      {/* Integrated Time Control - Auto-Calculates CRC */}
                      <div className="bg-white/50 p-6 rounded-3xl border border-[#d1d1b5] shadow-sm space-y-4">
                         <div className="flex items-center justify-between border-b border-[#e6e6c8] pb-3">
                            <div className="flex items-center gap-3">
                              <div className="bg-primary/10 p-2 rounded-xl">
                                <Clock className="h-6 w-6 text-primary" />
                              </div>
                              <div>
                                <h3 className="text-md font-black text-slate-800 uppercase">Technical Session Timing</h3>
                                <p className="text-[10px] text-slate-500 font-bold">التوقيت يتغير آلياً في الأسطر التقنية (0494, 1106, 1258...)</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-[#e6e6c8]">
                               <span className="text-[10px] font-black text-slate-400 uppercase">Auto Sync</span>
                               <Switch 
                                  checked={formData.useCurrentTime} 
                                  onCheckedChange={(checked) => setFormData({...formData, useCurrentTime: checked})}
                                />
                            </div>
                         </div>
                         
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                            <div className="space-y-2">
                               <Label className="text-[10px] font-bold text-slate-500 uppercase">Target Timestamp (Technical Layout)</Label>
                               <div className="relative">
                                  <Input 
                                    value={formData.useCurrentTime ? liveTimestamp : formData.customTimestamp} 
                                    onChange={(e) => setFormData({...formData, customTimestamp: e.target.value, useCurrentTime: false})}
                                    className="h-12 font-mono text-xl text-center tracking-widest bg-white border-primary/20"
                                  />
                                  {formData.useCurrentTime && (
                                    <Badge className="absolute right-3 top-1/2 -translate-y-1/2 bg-green-500 hover:bg-green-500">LIVE</Badge>
                                  )}
                               </div>
                            </div>
                            <div className="space-y-2">
                               <Label className="text-[10px] font-bold text-slate-500 uppercase">CRC Encoding Rule (Instant Calculation)</Label>
                               <div className="h-12 flex items-center justify-center bg-slate-900 rounded-xl font-mono text-2xl text-accent tracking-[0.5em] shadow-inner">
                                  {activeCRCCode}
                               </div>
                            </div>
                         </div>
                      </div>

                      {/* Comparison Headers */}
                      <div className="grid grid-cols-2 gap-10 border-b-2 border-[#d1d1b5] pb-2 px-2">
                        <div className="text-left font-black text-primary flex items-center gap-2 text-xs">
                          <Edit3 className="h-4 w-4" /> المعطيات المعدلة (MODIFIED OUTPUT)
                        </div>
                        <div className="text-right font-black text-[#8e8e63] flex items-center justify-end gap-2 text-xs">
                          المعطيات الأصلية (ORIGINAL INPUT) <RotateCcw className="h-3 w-3 opacity-50" />
                        </div>
                      </div>

                      {/* Dynamic Content based on Category */}
                      {formData.category === 'P' && (
                        <div className="space-y-8">
                          {/* OG 0491 */}
                          <div className="space-y-3 group">
                            <Label className="text-[11px] font-black text-[#6d6d45] uppercase tracking-widest bg-[#e9e9d1] px-3 py-1 rounded-full">Rabattement OG [0491]</Label>
                            <div className="grid grid-cols-2 gap-10 items-center">
                              {/* Modified Input (Left) */}
                              <div className="flex gap-3">
                                <div className="flex-1 space-y-1">
                                   <Label className="text-[9px] text-primary/60 font-black uppercase text-center block">Value</Label>
                                   <Input 
                                      value={editedData['MESURES_0491'] ?? parsedData['MESURES_0491'] ?? ''} 
                                      onChange={(e) => handleEditValue('MESURES_0491', e.target.value)}
                                      className="h-14 font-black text-2xl text-center bg-white border-primary ring-primary/10 shadow-lg"
                                    />
                                </div>
                                <div className="w-32 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">CRC Code</Label>
                                  <Input 
                                    value={editedData['CRC_0491'] ?? parsedData['CRC_0491'] ?? ''} 
                                    onChange={(e) => handleEditValue('CRC_0491', e.target.value)}
                                    className="h-14 text-sm text-center bg-slate-50 font-mono font-bold"
                                  />
                                </div>
                              </div>
                              {/* Original Value (Right) */}
                              <div className="flex gap-3 justify-end opacity-40 group-hover:opacity-100 transition-all">
                                <div className="w-32 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">Original CRC</Label>
                                  <div className="h-14 flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-500">
                                    {parsedData['CRC_0491'] || '-'}
                                  </div>
                                </div>
                                <div className="w-48 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">Original Value</Label>
                                  <div className="h-14 flex items-center justify-center bg-slate-100 rounded-2xl border border-slate-200 font-black text-2xl text-slate-400">
                                    {parsedData['MESURES_0491'] || '-'}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* OD 0493 */}
                          <div className="space-y-3 group">
                            <Label className="text-[11px] font-black text-[#6d6d45] uppercase tracking-widest bg-[#e9e9d1] px-3 py-1 rounded-full">Rabattement OD [0493]</Label>
                            <div className="grid grid-cols-2 gap-10 items-center">
                              {/* Modified Input (Left) */}
                              <div className="flex gap-3">
                                <div className="flex-1 space-y-1">
                                   <Label className="text-[9px] text-primary/60 font-black uppercase text-center block">Value</Label>
                                   <Input 
                                      value={editedData['MESURES_0493'] ?? parsedData['MESURES_0493'] ?? ''} 
                                      onChange={(e) => handleEditValue('MESURES_0493', e.target.value)}
                                      className="h-14 font-black text-2xl text-center bg-white border-primary ring-primary/10 shadow-lg"
                                    />
                                </div>
                                <div className="w-32 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">CRC Code</Label>
                                  <Input 
                                    value={editedData['CRC_0493'] ?? parsedData['CRC_0493'] ?? ''} 
                                    onChange={(e) => handleEditValue('CRC_0493', e.target.value)}
                                    className="h-14 text-sm text-center bg-slate-50 font-mono font-bold"
                                  />
                                </div>
                              </div>
                              {/* Original Value (Right) */}
                              <div className="flex gap-3 justify-end opacity-40 group-hover:opacity-100 transition-all">
                                <div className="w-32 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">Original CRC</Label>
                                  <div className="h-14 flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-500">
                                    {parsedData['CRC_0493'] || '-'}
                                  </div>
                                </div>
                                <div className="w-48 space-y-1">
                                  <Label className="text-[9px] text-slate-400 font-black uppercase text-center block">Original Value</Label>
                                  <div className="h-14 flex items-center justify-center bg-slate-100 rounded-2xl border border-slate-200 font-black text-2xl text-slate-400">
                                    {parsedData['MESURES_0493'] || '-'}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Identifiers & Mapping Section */}
                      <div className="space-y-4 pt-6 border-t border-[#e6e6c8]">
                        <Label className="text-[10px] font-black text-[#6d6d45] uppercase tracking-tighter">Identifiers & Global Sync</Label>
                        <div className="grid grid-cols-1 gap-4">
                          {['0401', '0320'].map((key) => (
                            <div key={key} className="grid grid-cols-2 gap-10 items-center group">
                              <div className="flex items-center gap-4">
                                <Badge className="bg-[#e9e9d1] text-[#6d6d45] font-mono text-[10px] h-8 w-16 flex items-center justify-center">[{key}]</Badge>
                                <div className="flex-1 bg-white border border-primary/20 rounded-xl p-3 font-mono text-sm text-primary font-bold shadow-sm">
                                  {key === '0320' ? `${formData.materialNumber}.${formData.category}` : (editedData[`MESURES_${key}`] ?? parsedData[`MESURES_${key}`] ?? '-')}
                                </div>
                              </div>
                              <div className="flex items-center gap-4 justify-end opacity-30 group-hover:opacity-100 transition-opacity">
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono text-xs text-slate-500 min-w-[200px] text-right">
                                  {parsedData[`MESURES_${key}`] || '-'}
                                </div>
                                <ArrowRightLeft className="h-4 w-4 text-slate-300" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Category F: Mapping Summary */}
                      {formData.category === 'F' && (
                        <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 space-y-4">
                          <div className="flex items-center gap-2 mb-2">
                             <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
                             <p className="text-[11px] font-black text-primary uppercase">F Category Session Sync Map (6 Line Update)</p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {['1106', '1206', '1135', '1235', '1258', '1007'].map(k => (
                              <div key={k} className="bg-white p-3 rounded-xl border border-primary/10 flex justify-between items-center shadow-sm">
                                <span className="font-bold text-[10px] text-slate-400">Line {k}:</span>
                                <div className="flex items-center gap-2">
                                   <span className="text-[10px] font-black text-primary">SYNC OK</span>
                                   <ChevronRight className="h-3 w-3 text-primary" />
                                </div>
                              </div>
                            ))}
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

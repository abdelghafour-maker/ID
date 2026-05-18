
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
  RotateCcw,
  Activity,
  Gauge,
  Clock,
  Edit3,
  ArrowRightLeft
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { downloadFile, formatTechnicalTimestamp, formatCRCTimestamp } from "@/lib/file-generator"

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

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted && formData.useCurrentTime) {
      setFormData(prev => ({ ...prev, customTimestamp: formatTechnicalTimestamp(new Date()) }))
    }
  }, [mounted, formData.useCurrentTime])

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
      
      // Auto-update CRC Code for Rabattement (الصيغة: CRC = Base + (Measure * 10))
      // نعتمد على الفرق بين القيمة الأصلية والمعدلة لتحديث الـ CRC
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
    const techTimestamp = formData.useCurrentTime ? formatTechnicalTimestamp(new Date()) : formData.customTimestamp
    const crcTimestamp = formatCRCTimestamp(techTimestamp)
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

        // 2. Category P logic (Time update 0494 + Manual Edits for 0491, 0493)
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

        // 4. Category R logic (NO auto-time update for 0403 as requested)
      }
      return line;
    });

    downloadFile(uploadedFile.name, updatedLines.join('\n'))
    toast({
      title: "تم التحميل بنجاح",
      description: `تم تصدير ملف الصنف ${category} مع التعديلات التقنية.`,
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
            {/* Left Panel: Configuration */}
            <div className="lg:col-span-4 space-y-6">
              <Card className="border-none shadow-2xl overflow-hidden rounded-3xl bg-white">
                <CardHeader className="bg-slate-900 text-white p-6">
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Layers className="h-6 w-6 text-accent" />
                    إعدادات الملف
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4">
                    <Label className="flex items-center gap-2 text-md font-bold text-slate-700">التصنيف المستهدف</Label>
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
                    <div className="space-y-2">
                      <Label htmlFor="material" className="text-sm font-bold text-slate-700">رقم المتيريال (Material No.)</Label>
                      <Input id="material" value={formData.materialNumber} onChange={(e) => setFormData({...formData, materialNumber: e.target.value})} className="h-10 font-mono" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="crc" className="text-sm font-bold text-slate-700">رقم CRC (CRC No.)</Label>
                      <Input id="crc" value={formData.crcNumber} onChange={(e) => setFormData({...formData, crcNumber: e.target.value})} className="h-10 font-mono" />
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-4">
                  <div className="w-full bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-xs font-bold text-slate-700">التحكم في التوقيت</span>
                      </div>
                      <Switch 
                        checked={formData.useCurrentTime} 
                        onCheckedChange={(checked) => setFormData({...formData, useCurrentTime: checked})}
                      />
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
                        {formatTechnicalTimestamp(new Date())}
                      </div>
                    )}
                  </div>

                  <Button onClick={handleDownloadReports} disabled={!isFormValid || !uploadedFile} className="w-full h-12 text-lg font-black rounded-xl shadow-lg">
                    <Download className="mr-2 h-5 w-5" /> تعديل وتحميل التقرير
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Right Panel: Live Editor Comparison */}
            <div className="lg:col-span-8 w-full">
              <Card className="border-none shadow-xl overflow-hidden rounded-3xl bg-[#fdfdf3] border border-[#e6e6c8] min-h-[600px] w-full">
                <CardHeader className="bg-[#e9e9d1] border-b border-[#d1d1b5] p-4 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-black text-[#6d6d45] flex items-center gap-2 uppercase tracking-tighter">
                    <Activity className="h-4 w-4" /> Technical Insights & Live Editor
                  </CardTitle>
                  {uploadedFile && (
                    <Badge variant="outline" className="bg-white/50 border-[#d1d1b5] text-[#6d6d45] font-bold">
                      SIDE-BY-SIDE COMPARISON
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="p-6 space-y-8 text-[11px] font-medium text-[#5c5c3d]">
                  {!parsedData ? (
                    <div className="flex flex-col items-center justify-center py-40 text-[#b5b58c]">
                      <Gauge className="h-16 w-16 mb-4 opacity-20" />
                      <p className="font-bold text-lg">يرجى رفع ملف لبدء عملية التعديل والمقارنة</p>
                    </div>
                  ) : (
                    <div className="space-y-10 animate-in fade-in duration-500">
                      
                      {/* Comparison Headers */}
                      <div className="grid grid-cols-2 gap-8 border-b border-[#d1d1b5] pb-2">
                        <div className="text-left font-black text-primary flex items-center gap-2">
                          <Edit3 className="h-4 w-4" /> المعطيات المعدلة (Modified)
                        </div>
                        <div className="text-right font-black text-[#8e8e63] flex items-center justify-end gap-2">
                          المعطيات الأصلية (Original) <RotateCcw className="h-3 w-3 opacity-50" />
                        </div>
                      </div>

                      {/* P Category Specific Section */}
                      {formData.category === 'P' && (
                        <div className="space-y-8">
                          {/* OG 0491 */}
                          <div className="space-y-2">
                            <Label className="text-[10px] font-bold text-[#6d6d45] uppercase">Rabattement OG (0491)</Label>
                            <div className="grid grid-cols-2 gap-8 items-center">
                              {/* Modified Input (Left) */}
                              <div className="flex gap-2">
                                <Input 
                                  value={editedData['MESURES_0491'] ?? parsedData['MESURES_0491'] ?? ''} 
                                  onChange={(e) => handleEditValue('MESURES_0491', e.target.value)}
                                  className="h-12 font-black text-xl text-center bg-white border-primary/30 ring-primary/20"
                                />
                                <div className="flex flex-col gap-1 w-24">
                                  <Label className="text-[8px] text-center opacity-50 uppercase">CRC Code</Label>
                                  <Input 
                                    value={editedData['CRC_0491'] ?? parsedData['CRC_0491'] ?? ''} 
                                    onChange={(e) => handleEditValue('CRC_0491', e.target.value)}
                                    className="h-8 text-[10px] text-center bg-white/50 font-mono"
                                  />
                                </div>
                              </div>
                              {/* Original Value (Right) */}
                              <div className="flex gap-2 justify-end opacity-60">
                                <div className="flex flex-col gap-1 w-24">
                                  <Label className="text-[8px] text-center opacity-50 uppercase">Orig CRC</Label>
                                  <div className="h-8 flex items-center justify-center bg-slate-100 rounded border border-slate-200 font-mono text-[10px]">
                                    {parsedData['CRC_0491'] || '-'}
                                  </div>
                                </div>
                                <div className="h-12 w-32 flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 font-black text-xl text-slate-400">
                                  {parsedData['MESURES_0491'] || '-'}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* OD 0493 */}
                          <div className="space-y-2">
                            <Label className="text-[10px] font-bold text-[#6d6d45] uppercase">Rabattement OD (0493)</Label>
                            <div className="grid grid-cols-2 gap-8 items-center">
                              {/* Modified Input (Left) */}
                              <div className="flex gap-2">
                                <Input 
                                  value={editedData['MESURES_0493'] ?? parsedData['MESURES_0493'] ?? ''} 
                                  onChange={(e) => handleEditValue('MESURES_0493', e.target.value)}
                                  className="h-12 font-black text-xl text-center bg-white border-primary/30 ring-primary/20"
                                />
                                <div className="flex flex-col gap-1 w-24">
                                  <Label className="text-[8px] text-center opacity-50 uppercase">CRC Code</Label>
                                  <Input 
                                    value={editedData['CRC_0493'] ?? parsedData['CRC_0493'] ?? ''} 
                                    onChange={(e) => handleEditValue('CRC_0493', e.target.value)}
                                    className="h-8 text-[10px] text-center bg-white/50 font-mono"
                                  />
                                </div>
                              </div>
                              {/* Original Value (Right) */}
                              <div className="flex gap-2 justify-end opacity-60">
                                <div className="flex flex-col gap-1 w-24">
                                  <Label className="text-[8px] text-center opacity-50 uppercase">Orig CRC</Label>
                                  <div className="h-8 flex items-center justify-center bg-slate-100 rounded border border-slate-200 font-mono text-[10px]">
                                    {parsedData['CRC_0493'] || '-'}
                                  </div>
                                </div>
                                <div className="h-12 w-32 flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 font-black text-xl text-slate-400">
                                  {parsedData['MESURES_0493'] || '-'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* General Key-Value Comparison for Other Relevant Fields */}
                      <div className="space-y-4">
                        <Label className="text-[10px] font-bold text-[#6d6d45] uppercase border-b border-[#e6e6c8] block pb-1">Additional Technical Identifiers</Label>
                        <div className="grid grid-cols-1 gap-4">
                          {['0401', '0403', '0320'].map((key) => (
                            <div key={key} className="grid grid-cols-2 gap-8 items-center group">
                              <div className="flex items-center gap-3">
                                <Badge variant="secondary" className="bg-[#e9e9d1] text-[#6d6d45] font-mono text-[9px]">[{key}]</Badge>
                                <div className="flex-1 bg-white/80 border border-primary/10 rounded-lg p-2 font-mono text-[10px] text-primary">
                                  {editedData[`MESURES_${key}`] ?? parsedData[`MESURES_${key}`] ?? '-'}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 justify-end opacity-40 group-hover:opacity-100 transition-opacity">
                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono text-[10px] text-slate-500 min-w-[150px] text-right">
                                  {parsedData[`MESURES_${key}`] || '-'}
                                </div>
                                <ArrowRightLeft className="h-3 w-3 text-slate-300" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Category F: Timestamp Summary */}
                      {formData.category === 'F' && (
                        <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 space-y-3">
                          <p className="text-[10px] font-black text-primary uppercase">F Category Automated Update Map</p>
                          <div className="grid grid-cols-3 gap-2">
                            {['1106', '1206', '1135', '1235', '1258', '1007'].map(k => (
                              <div key={k} className="bg-white p-2 rounded border border-primary/5 flex justify-between items-center">
                                <span className="font-bold text-[9px] text-slate-400">{k}:</span>
                                <span className="text-[9px] font-black text-primary">NEW TIMESTAMP</span>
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

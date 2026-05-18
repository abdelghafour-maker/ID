"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Car, 
  User, 
  ClipboardCheck, 
  AlertTriangle, 
  Download, 
  Loader2, 
  CheckCircle2,
  BrainCircuit,
  FileText,
  Hash,
  Binary
} from "lucide-react"
import { validateInspectionData, ValidateInspectionDataInput, ValidateInspectionDataOutput } from "@/ai/flows/inspection-data-validator"
import { useToast } from "@/hooks/use-toast"
import { generateInspectionFile, downloadFile } from "@/lib/file-generator"

const componentList = [
  "Braking System", "Steering", "Visibility", "Lighting Equipment", 
  "Axles, Wheels, Tires, Suspension", "Chassis and Chassis Attachments", 
  "Other Equipment", "Nuisance (Noise, Emissions)"
]

function InspectionForm() {
  const { toast } = useToast()
  const searchParams = useSearchParams()
  const protocol = searchParams.get("protocol") || "VL1"
  
  const [activeTab, setActiveTab] = useState("vehicle")
  const [isValidating, setIsValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<ValidateInspectionDataOutput | null>(null)
  
  const [formData, setFormData] = useState<ValidateInspectionDataInput>({
    protocol: protocol,
    vehicle: {
      make: "",
      model: "",
      vin: "",
      year: new Date().getFullYear(),
      odometer: 0,
      vehicleType: "car",
      materialNumber: "",
      crcNumber: "",
    },
    inspectionDate: new Date().toISOString(),
    inspectorName: "",
    inspectionItems: componentList.map(comp => ({
      component: comp,
      status: "pass",
      notes: ""
    })),
    overallCondition: "",
  })

  useEffect(() => {
    if (protocol) {
      setFormData(prev => ({ ...prev, protocol }))
    }
  }, [protocol])

  const handleVehicleChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      vehicle: { ...prev.vehicle, [field]: value }
    }))
  }

  const handleItemChange = (index: number, field: string, value: string) => {
    const newItems = [...formData.inspectionItems]
    newItems[index] = { ...newItems[index], [field]: value }
    setFormData(prev => ({ ...prev, inspectionItems: newItems }))
  }

  const handleValidate = async () => {
    setIsValidating(true)
    try {
      const result = await validateInspectionData(formData)
      setValidationResult(result)
      setActiveTab("ai-validation")
      toast({
        title: "AI Analysis Complete",
        description: result.isValid ? "Report consistent with norms." : "Anomalies detected in the data.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Failed to connect to AI validation service."
      })
    } finally {
      setIsValidating(false)
    }
  }

  const handleDownloadReports = () => {
    const formats: ('p' | 'o' | 'f' | 's' | 'r')[] = ['p', 'o', 'f', 's', 'r']
    formats.forEach(f => {
      const { fileName, content } = generateInspectionFile(f, formData)
      downloadFile(fileName, content)
    })
    toast({
      title: "Files Generated",
      description: "Successfully generated .p, .o, .f, .s, and .r inspection files."
    })
  }

  return (
    <main className="p-6 max-w-5xl mx-auto w-full">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">Technical Inspection Entry</h1>
          <p className="text-muted-foreground text-sm uppercase font-bold tracking-widest">Protocol: {protocol}</p>
        </div>
        <div className="bg-primary/10 text-primary px-4 py-2 rounded-full font-bold">
          {protocol} MODE
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 h-12">
          <TabsTrigger value="vehicle" className="gap-2">
            <Car className="h-4 w-4" /> Vehicle
          </TabsTrigger>
          <TabsTrigger value="inspection" className="gap-2">
            <ClipboardCheck className="h-4 w-4" /> Components
          </TabsTrigger>
          <TabsTrigger value="ai-validation" className="gap-2">
            <BrainCircuit className="h-4 w-4" /> AI Check
          </TabsTrigger>
          <TabsTrigger value="summary" className="gap-2">
            <FileText className="h-4 w-4" /> Export
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vehicle">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-primary">Vehicle Specifications</CardTitle>
              <CardDescription>Enter the basic vehicle and owner information.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="vin">VIN (Vehicle Identification Number)</Label>
                <Input id="vin" placeholder="Enter 17-digit VIN" value={formData.vehicle.vin} onChange={(e) => handleVehicleChange("vin", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Vehicle Type</Label>
                <Select value={formData.vehicle.vehicleType} onValueChange={(val) => handleVehicleChange("vehicleType", val)}>
                  <SelectTrigger id="type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="car">Passenger Car</SelectItem>
                    <SelectItem value="truck">Commercial Truck</SelectItem>
                    <SelectItem value="motorcycle">Motorcycle</SelectItem>
                    <SelectItem value="bus">Bus</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Special fields for PL protocol */}
              {protocol === "PL" && (
                <>
                  <div className="space-y-2 bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <Label htmlFor="material" className="flex items-center gap-2 text-blue-700">
                      <Hash className="h-4 w-4" /> رقم المتيريال (Material No.)
                    </Label>
                    <Input id="material" placeholder="Enter Material Number" value={formData.vehicle.materialNumber} onChange={(e) => handleVehicleChange("materialNumber", e.target.value)} className="border-blue-200" />
                  </div>
                  <div className="space-y-2 bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <Label htmlFor="crc" className="flex items-center gap-2 text-blue-700">
                      <Binary className="h-4 w-4" /> رقم CRC
                    </Label>
                    <Input id="crc" placeholder="Enter CRC Number" value={formData.vehicle.crcNumber} onChange={(e) => handleVehicleChange("crcNumber", e.target.value)} className="border-blue-200" />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="make">Make</Label>
                <Input id="make" placeholder="e.g. Toyota" value={formData.vehicle.make} onChange={(e) => handleVehicleChange("make", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Input id="model" placeholder="e.g. Corolla" value={formData.vehicle.model} onChange={(e) => handleVehicleChange("model", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="year">Manufacturing Year</Label>
                <Input id="year" type="number" value={formData.vehicle.year} onChange={(e) => handleVehicleChange("year", parseInt(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="odometer">Odometer (km)</Label>
                <Input id="odometer" type="number" value={formData.vehicle.odometer} onChange={(e) => handleVehicleChange("odometer", parseInt(e.target.value))} />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="inspector">Inspector Name</Label>
                <Input id="inspector" placeholder="Official Inspector Name" value={formData.inspectorName} onChange={(e) => setFormData({...formData, inspectorName: e.target.value})} />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={() => setActiveTab("inspection")} className="bg-primary">Next Step: Components</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="inspection">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-primary">Detailed Technical Results</CardTitle>
              <CardDescription>Capture status for all mandatory inspection components.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {formData.inspectionItems.map((item, index) => (
                <div key={item.component} className="p-4 bg-muted/30 rounded-lg border border-border/50">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div className="font-medium text-sm text-primary">{item.component}</div>
                    <div>
                      <Select value={item.status} onValueChange={(val) => handleItemChange(index, "status", val)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pass">Pass</SelectItem>
                          <SelectItem value="fail">Fail</SelectItem>
                          <SelectItem value="warning">Warning</SelectItem>
                          <SelectItem value="not_applicable">N/A</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Input 
                        placeholder="Add notes..." 
                        value={item.notes} 
                        onChange={(e) => handleItemChange(index, "notes", e.target.value)} 
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-4 border-t">
                <Label htmlFor="overall">Overall Assessment Summary</Label>
                <Textarea 
                  id="overall" 
                  placeholder="Summary of findings..." 
                  className="mt-2" 
                  value={formData.overallCondition} 
                  onChange={(e) => setFormData({...formData, overallCondition: e.target.value})}
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={() => setActiveTab("vehicle")}>Back</Button>
              <Button onClick={handleValidate} className="bg-accent text-accent-foreground" disabled={isValidating}>
                {isValidating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : <><BrainCircuit className="mr-2 h-4 w-4" /> AI Validate & Review</>}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="ai-validation">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="h-6 w-6 text-accent" />
                AI Consistency Analysis
              </CardTitle>
              <CardDescription>Cross-referencing inspection data against industry norms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {validationResult ? (
                <>
                  <div className={`p-4 rounded-lg flex items-start gap-3 ${validationResult.isValid ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
                    {validationResult.isValid ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className={`font-bold ${validationResult.isValid ? 'text-green-800' : 'text-amber-800'}`}>
                        {validationResult.isValid ? "Data Validated" : "Action Required"}
                      </p>
                      <p className="text-sm mt-1 text-muted-foreground">{validationResult.validationReport}</p>
                    </div>
                  </div>

                  {validationResult.anomalies.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Detected Anomalies</h4>
                      {validationResult.anomalies.map((anomaly, idx) => (
                        <div key={idx} className="p-3 border rounded-md flex items-start justify-between bg-white">
                          <div className="space-y-1">
                            <p className="text-sm font-bold">{anomaly.component}</p>
                            <p className="text-xs text-muted-foreground">{anomaly.description}</p>
                            {anomaly.suggestedCorrection && (
                              <p className="text-xs font-medium text-accent italic">Correction: {anomaly.suggestedCorrection}</p>
                            )}
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            anomaly.severity === 'critical' ? 'bg-red-100 text-red-700' :
                            anomaly.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {anomaly.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Run AI Validation to see insights.</p>
                  <Button variant="outline" className="mt-4" onClick={handleValidate}>Start Analysis</Button>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={() => setActiveTab("inspection")}>Back to Entry</Button>
              <Button onClick={() => setActiveTab("summary")} className="bg-primary">Continue to Finalize</Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="summary">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Report Finalization</CardTitle>
              <CardDescription>Generate specialized industrial inspection files.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-primary/5 p-6 rounded-xl border border-primary/10">
                <div className="flex items-center gap-4 mb-4">
                  <div className="bg-primary p-3 rounded-full">
                    <FileText className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-primary">Multi-Format Batch Export</h3>
                    <p className="text-sm text-muted-foreground">System will generate .p, .o, .f, .s, and .r files simultaneously.</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {['.P', '.O', '.F', '.S', '.R'].map(ext => (
                    <div key={ext} className="bg-white p-3 border rounded text-center">
                      <span className="text-xs font-bold text-primary">{ext}</span>
                      <p className="text-[10px] text-muted-foreground mt-1">Ready</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="font-semibold text-sm">Review Summary</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-muted/50 rounded flex justify-between">
                    <span className="text-muted-foreground">Vehicle:</span>
                    <span className="font-medium">{formData.vehicle.make} {formData.vehicle.model}</span>
                  </div>
                  <div className="p-3 bg-muted/50 rounded flex justify-between">
                    <span className="text-muted-foreground">VIN:</span>
                    <span className="font-medium font-mono text-xs">{formData.vehicle.vin}</span>
                  </div>
                  {protocol === "PL" && (
                    <>
                      <div className="p-3 bg-blue-50/50 rounded flex justify-between">
                        <span className="text-muted-foreground">Material No:</span>
                        <span className="font-medium">{formData.vehicle.materialNumber}</span>
                      </div>
                      <div className="p-3 bg-blue-50/50 rounded flex justify-between">
                        <span className="text-muted-foreground">CRC No:</span>
                        <span className="font-medium">{formData.vehicle.crcNumber}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={() => setActiveTab("ai-validation")}>Review Validation</Button>
              <Button onClick={handleDownloadReports} className="bg-accent text-accent-foreground px-8">
                <Download className="mr-2 h-4 w-4" /> Download All Files
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  )
}

export default function NewInspectionPage() {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">Technical Inspection Protocol</h1>
          </div>
        </header>

        <Suspense fallback={<div className="p-6 flex justify-center"><Loader2 className="animate-spin" /></div>}>
          <InspectionForm />
        </Suspense>
      </SidebarInset>
    </div>
  )
}

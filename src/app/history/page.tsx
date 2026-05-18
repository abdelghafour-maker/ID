"use client"

import { useState } from "react"
import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { 
  Search, 
  FileSearch, 
  Download, 
  Eye, 
  MoreVertical,
  Calendar,
  Filter,
  ArrowUpDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const mockHistory = [
  { id: '1', vin: 'WBA53AG01LF123456', make: 'BMW', model: '3 Series', inspector: 'John Doe', date: '2024-05-15', status: 'Pass' },
  { id: '2', vin: '1FA6P8CF5F5123456', make: 'Ford', model: 'Mustang', inspector: 'Jane Smith', date: '2024-05-14', status: 'Warning' },
  { id: '3', vin: 'TMLU1234567890123', make: 'Toyota', model: 'Hilux', inspector: 'John Doe', date: '2024-05-13', status: 'Pass' },
  { id: '4', vin: 'JHMCL2650CS123456', make: 'Honda', model: 'Accord', inspector: 'Jane Smith', date: '2024-05-12', status: 'Pass' },
  { id: '5', vin: 'WDC1660241A123456', make: 'Mercedes', model: 'GLE', inspector: 'John Doe', date: '2024-05-10', status: 'Fail' },
  { id: '6', vin: 'SALGS2BE4EA123456', make: 'Land Rover', model: 'Defender', inspector: 'Jane Smith', date: '2024-05-09', status: 'Pass' },
]

export default function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredHistory = mockHistory.filter(item => 
    item.vin.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.model.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">Report Repository</h1>
          </div>
        </header>

        <main className="p-6">
          <Card className="border-none shadow-sm mb-6">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Historical Inspections</CardTitle>
                <CardDescription>Search and manage all past generated report files.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2">
                  <Filter className="h-4 w-4" /> Filter
                </Button>
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowUpDown className="h-4 w-4" /> Sort
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search by VIN, Make, or Model..." 
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="border rounded-lg">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Vehicle Details</TableHead>
                      <TableHead>VIN</TableHead>
                      <TableHead>Inspector</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredHistory.length > 0 ? (
                      filteredHistory.map((report) => (
                        <TableRow key={report.id}>
                          <TableCell className="font-medium">
                            {report.make} {report.model}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{report.vin}</TableCell>
                          <TableCell>{report.inspector}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3 w-3" />
                              {report.date}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                              report.status === 'Pass' ? 'bg-green-100 text-green-700' : 
                              report.status === 'Fail' ? 'bg-red-100 text-red-700' : 
                              'bg-amber-100 text-amber-700'
                            }`}>
                              {report.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Report Options</DropdownMenuLabel>
                                <DropdownMenuItem className="gap-2">
                                  <Eye className="h-4 w-4" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2">
                                  <Download className="h-4 w-4" /> Download Files (.zip)
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive gap-2">
                                  Archive Report
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center">
                          <div className="flex flex-col items-center justify-center text-muted-foreground">
                            <FileSearch className="h-8 w-8 mb-2 opacity-20" />
                            <p>No matching reports found in repository.</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </main>
      </SidebarInset>
    </div>
  )
}
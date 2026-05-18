"use client"

import { AppSidebar } from "@/components/AppSidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  FileCheck, 
  FileWarning, 
  Files, 
  Plus, 
  ArrowRight,
  TrendingUp,
  Activity
} from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

const data = [
  { name: 'Mon', count: 12 },
  { name: 'Tue', count: 18 },
  { name: 'Wed', count: 15 },
  { name: 'Thu', count: 22 },
  { name: 'Fri', count: 25 },
  { name: 'Sat', count: 10 },
  { name: 'Sun', count: 5 },
];

const chartConfig = {
  count: {
    label: "Inspections",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

const stats = [
  { label: 'Total Reports', value: '432', icon: Files, color: 'text-primary' },
  { label: 'Passed Inspections', value: '385', icon: FileCheck, color: 'text-green-500' },
  { label: 'Flagged Anomalies', value: '47', icon: FileWarning, color: 'text-amber-500' },
  { label: 'System Efficiency', value: '98.4%', icon: Activity, color: 'text-accent' },
]

const recentReports = [
  { id: '1', vin: 'JHM...321', make: 'Honda', model: 'Civic', date: '2024-05-20', status: 'Passed' },
  { id: '2', vin: 'WBA...987', make: 'BMW', model: 'X5', date: '2024-05-19', status: 'Warning' },
  { id: '3', vin: '1FT...456', make: 'Ford', model: 'F-150', date: '2024-05-18', status: 'Passed' },
  { id: '4', vin: 'TML...112', make: 'Toyota', model: 'Camry', date: '2024-05-18', status: 'Passed' },
]

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />
      <SidebarInset className="flex-1 overflow-auto">
        <header className="flex h-16 items-center border-b px-6 bg-white shrink-0 sticky top-0 z-10 shadow-sm">
          <SidebarTrigger />
          <div className="ml-4 flex-1">
            <h1 className="text-xl font-bold text-primary">Inspection Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button asChild size="sm" className="bg-primary hover:bg-primary/90">
              <Link href="/new-inspection">
                <Plus className="mr-2 h-4 w-4" /> New Inspection
              </Link>
            </Button>
          </div>
        </header>

        <main className="p-6 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat) => (
              <Card key={stat.label} className="border-none shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-full bg-background border ${stat.color}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart Area */}
            <Card className="lg:col-span-2 border-none shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-accent" />
                  Inspection Volume
                </CardTitle>
                <CardDescription>Daily reports generated over the last 7 days</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ChartContainer config={chartConfig}>
                    <AreaChart data={data}>
                      <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} />
                      <Tooltip 
                        content={<ChartTooltipContent />}
                        cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1 }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="count" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorCount)" 
                      />
                    </AreaChart>
                  </ChartContainer>
                </div>
              </CardContent>
            </Card>

            {/* Recent Reports */}
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest vehicle inspections</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentReports.map((report) => (
                    <div key={report.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                      <div>
                        <p className="font-semibold text-sm">{report.make} {report.model}</p>
                        <p className="text-xs text-muted-foreground">{report.vin}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          report.status === 'Passed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {report.status}
                        </span>
                        <p className="text-[10px] text-muted-foreground mt-1">{report.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t">
                  <Button variant="ghost" className="w-full text-xs text-primary" asChild>
                    <Link href="/history">
                      View Repository <ArrowRight className="ml-2 h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </SidebarInset>
    </div>
  )
}

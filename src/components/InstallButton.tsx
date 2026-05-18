
"use client"

import { useState, useEffect } from "react"
import { Download, Monitor } from "lucide-react"
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"

export function InstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault()
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e)
      setIsVisible(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return

    // Show the install prompt
    deferredPrompt.prompt()
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt')
    } else {
      console.log('User dismissed the install prompt')
    }
    
    // We've used the prompt, and can't use it again
    setDeferredPrompt(null)
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <SidebarMenuItem>
      <SidebarMenuButton 
        onClick={handleInstallClick}
        className="text-accent hover:bg-accent/10 transition-colors h-12 mt-4 border border-accent/20 border-dashed"
        tooltip="تحميل التطبيق على الحاسوب"
      >
        <Monitor className="h-5 w-5" />
        <span className="font-black text-sm">تثبيت التطبيق على الجهاز</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

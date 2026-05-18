
import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TechReport Forge',
    short_name: 'TechForge',
    description: 'Technical Vehicle Inspection Report Generator',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#1e293b',
    icons: [
      {
        src: 'https://picsum.photos/seed/app-icon/192/192',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: 'https://picsum.photos/seed/app-icon/512/512',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}

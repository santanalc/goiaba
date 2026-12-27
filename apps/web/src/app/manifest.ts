import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Goiaba', short_name: 'Goiaba', description: 'Diário', lang: 'pt-BR',
    start_url: '/', display: 'standalone', background_color: '#fbf7fa', theme_color: '#fbf7fa',
    icons: [192, 512].map((n) => ({ src: `/icone-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  }
}

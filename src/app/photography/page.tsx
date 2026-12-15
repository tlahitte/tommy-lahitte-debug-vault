import type { Metadata } from 'next'
import Exhibition from '@/components/photography/Exhibition'

export const metadata: Metadata = {
  title: 'Still Hours — Photography',
  description:
    'Explore 98 photographs by Tommy Lahitte, from Hong Kong harbour to the coast. Walk through the 3D exhibition or browse the index.',
  alternates: { canonical: 'https://tommylahitte.com/photography/' },
}
export default function PhotographyPage() {
  return <Exhibition />
}

import type { Metadata } from 'next'
import PageBanner from '@/components/ui/PageBanner'
import { prints } from '@/components/photography/prints'
import Exhibition from '@/components/photography/Exhibition'

export const metadata: Metadata = {
  title: 'Still Hours — Photography',
  description:
    'Explore 98 photographs by Tommy Lahitte, from Hong Kong harbour to the coast. Walk through the 3D exhibition or browse the index.',
  alternates: { canonical: 'https://tommylahitte.com/photography/' },
}
export default function PhotographyPage() {
  const cover = prints.find((print) => print.id === 'in-bloom') ?? prints[0]

  return (
    <>
      <PageBanner
        page="photography"
        title="Photography"
        subtitle={`Explore Still Hours, a collection of ${prints.length} photographs with three hidden in the room.`}
        image={{
          src: cover.small,
          srcSet: `${cover.small} 896w, ${cover.large} 2048w`,
          credit: cover.title,
        }}
      />
      <Exhibition />
    </>
  )
}

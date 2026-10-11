import Coverflow from './Coverflow.jsx'
import { img, realms } from './aboutContent.js'

const items = realms.map((realm) => ({
  ...realm,
  title: realm.name,
  ambient: img(realm.image, 240),
}))

export default function RealmCarousel() {
  return (
    <Coverflow
      items={items}
      kicker="The World"
      title="Realms of the Opus"
      intro="Glimpses of the places your choices will carry you — drag, swipe, or use the arrows to wander."
      label="Realms of the Opus"
      noun="realm"
      renderMedia={(realm) => (
        <img src={img(realm.image, 1100)} alt={realm.name} draggable="false" loading="lazy" className="h-full w-full object-cover" />
      )}
      // Landscape 16:10 slides; stage height = slide height + reflection room
      frameClass="aspect-[16/10]"
      slideClass="w-[clamp(240px,46vw,640px)] max-[699px]:w-[clamp(240px,74vw,640px)]"
      stageClass="h-[calc(clamp(150px,28.75vw,400px)+140px)] max-[699px]:h-[calc(clamp(150px,46.25vw,400px)+70px)]"
      spread={[0.66, 0.82]}
    />
  )
}

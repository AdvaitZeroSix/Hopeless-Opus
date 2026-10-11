import Coverflow from './Coverflow.jsx'
import { team } from './aboutContent.js'

const toItems = (members) => members.map((member) => ({
  ...member,
  title: member.name,
  line: member.fact,
  ambient: member.photo || undefined,
}))

const coreItems = toItems(team.core)
const organisingItems = toItems(team.organising)

function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

function MemberMedia({ member }) {
  if (member.photo) {
    return <img src={member.photo} alt={member.name} draggable="false" loading="lazy" className="h-full w-full object-cover" />
  }
  // Monogram card until a photo is added
  return (
    <div className="grid h-full w-full place-items-center bg-[radial-gradient(ellipse_at_50%_35%,rgb(150_93_25/0.35),transparent_65%),linear-gradient(160deg,#3f2a18,#170b04)]" aria-hidden="true">
      <div className="grid h-28 w-28 rotate-45 place-items-center border border-[#d6ae67]/60 max-[620px]:h-20 max-[620px]:w-20">
        <span className="-rotate-45 font-cinzel text-[36px] font-bold text-[#f5cf6e] max-[620px]:text-[26px]">{initials(member.name)}</span>
      </div>
    </div>
  )
}

// Portrait 3:4 member cards; stage height = slide height (4/3 of the width)
// plus room for the reflection
const memberCard = {
  noun: 'team member',
  renderMedia: (member) => <MemberMedia member={member} />,
  frameClass: 'aspect-[3/4]',
  slideClass: 'w-[clamp(200px,24vw,340px)] max-[699px]:w-[clamp(200px,58vw,340px)]',
  stageClass: 'h-[calc(clamp(267px,32vw,453px)+130px)] max-[699px]:h-[calc(clamp(267px,77.33vw,453px)+70px)]',
  spread: [0.92, 0.86],
}

// Core team first, organising team directly below it
export default function TeamCarousel() {
  return (
    <>
      <Coverflow
        {...memberCard}
        items={coreItems}
        kicker="The Keepers"
        title="Core Team"
        intro="The people working tirelessly to craft unforgettable experiences and challenging adventures for every participant."
        label="Core Team"
      />
      <Coverflow
        {...memberCard}
        items={organisingItems}
        kicker="The Hands Behind It"
        title="Organising Team"
        intro="The crew who keep every stop of the journey running."
        label="Organising Team"
      />
    </>
  )
}

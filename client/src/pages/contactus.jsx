import PageShell, { glassBox } from '../components/PageShell.jsx'

const phoneIcon = (
  <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-[1.5]" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
)
const mailIcon = (
  <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-[1.5]" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
)

const contacts = [
  { label: 'Nishant Golhani', value: '9131730001', href: 'tel:+919131730001', action: 'Call', icon: phoneIcon },
  { label: 'Advait Saxena', value: '9162267411', href: 'tel:+919162267411', action: 'Call', icon: phoneIcon },
  { label: 'Email', value: 'acumentt26@manipal.edu', href: 'mailto:acumentt26@manipal.edu', action: 'Write to us', icon: mailIcon, wide: true },
]

export default function ContactUs() {
  return (
    <PageShell
      kicker="Reach the team"
      title="Contact us"
      intro="Questions about Hopeless Opus? Contact us directly. We'll get back to you as soon as we can."
      compact
    >
      <ul className="m-0 mt-4 grid list-none grid-cols-2 gap-3 p-0 max-[900px]:grid-cols-1">
        {contacts.map((item) => (
          <li key={item.label} className={`flex ${item.wide ? 'col-span-2 max-[900px]:col-span-1' : ''}`}>
            <a
              href={item.href}
              className={`${glassBox} group flex w-full flex-col items-center gap-2 px-6 py-5 text-center text-[#ece2d1] no-underline transition-[background-color,border-color,translate] duration-200 hover:-translate-y-1 hover:border-[#e8c877] hover:bg-[#0d0703]/75 focus-visible:border-[#e8c877]`}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full border border-[#d6ae67]/60 bg-[#d6ae67]/10 text-[#e8c877] transition group-hover:bg-[#d6ae67]/25">
                {item.icon}
              </span>
              <span className="text-[13px] font-bold uppercase tracking-[.35em] text-[#d6ae67]">{item.label}</span>
              <span className="break-words text-[clamp(18px,1.8vw,24px)] font-bold leading-[1.2] text-[#ecd08a] [text-shadow:0_2px_0_rgb(0_0_0/0.55)]">{item.value}</span>
              <span className="text-[12px] font-bold uppercase tracking-[.3em] text-[#c9b48f] transition group-hover:text-[#ecd08a]">{item.action} →</span>
            </a>
          </li>
        ))}
      </ul>
    </PageShell>
  )
}

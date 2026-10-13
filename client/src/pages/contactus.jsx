import Navbar from '../components/Navbar.jsx'
import assetMap from '../story/cloudinaryAssetMap.json'
import scrollImage from '../assets/website/scroll.webp'

const backgroundVideo = assetMap['assets/home-page-bg.mp4']

const phoneIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.6]" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
)
const mailIcon = (
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.6]" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
)

const contacts = [
  { label: 'Contact Us · Viraj', value: '999xxxxxx', href: 'tel:999xxxxxx', action: 'Call', icon: phoneIcon },
  { label: 'Contact Us · Sumeet', value: '999xxxxx', href: 'tel:999xxxxx', action: 'Call', icon: phoneIcon },
  { label: 'Email', value: 'jobelessopus@acumen.com', href: 'mailto:jobelessopus@acumen.com', action: 'Mail', icon: mailIcon },
]

export default function ContactUs() {
  return (
    <div className="relative isolate min-h-screen w-full overflow-hidden bg-[#17100b] font-serif">
      <video
        className="absolute inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>
      <div
        className="pointer-events-none absolute inset-0 z-[-2] h-full w-full bg-[linear-gradient(90deg,rgba(17,9,5,0.56)_0%,rgba(28,15,7,0.11)_48%,rgba(14,8,4,0.38)_100%),linear-gradient(0deg,rgba(19,10,5,0.28),transparent_38%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />
      <Navbar />
      <div className="flex items-center justify-center p-10">
      <div className="relative w-full max-w-[825px] min-h-[680px] border border-[#d6ae67]/50 bg-[#321d0b] px-[22px] pb-[70px] shadow-[0_0_60px_rgb(0_0_0/0.5),inset_0_0_0_4px_rgba(38,19,8,0.6),inset_0_0_0_5px_rgba(205,153,67,0.35)]">

        {/* Title on the painted scroll */}
        <div className="flex justify-center">
          <div className="relative grid aspect-[2000/819] w-[min(400px,90%)] place-items-center drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]">
            <img src={scrollImage} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none" />
            <h1 className="relative m-0 text-[clamp(28px,4vw,42px)] font-bold tracking-[-1px] text-[#090806]">
              CONTACT US
            </h1>
          </div>
        </div>

        {/* Contact details */}
        <div className="mx-auto mt-[24px] max-w-[560px] text-center text-[#d9b87d]">
          <h2 className="m-0 mb-2 font-cinzel text-[31px] font-bold leading-none text-[#e8c877] [text-shadow:0_2px_0_rgb(0_0_0/0.55),0_0_36px_rgb(255_154_61/0.22)]">
            Reach the team
          </h2>
          <p className="m-0 mb-8 text-[17px] font-bold leading-[1.45] text-[#c39c62]">
            Questions about Hopeless Opus? Contact us directly —
            we&apos;ll get back to you ASAP.
          </p>

          <div className="flex flex-col gap-4 text-left">
            {contacts.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="group flex items-center gap-4 rounded-[7px] border border-[#d6ae67]/45 bg-[#0d0703]/55 px-5 py-4 text-[#ead7b5] no-underline shadow-[0_8px_24px_rgb(0_0_0/0.35)] backdrop-blur-[3px] transition duration-200 hover:-translate-y-0.5 hover:border-[#e8c877] hover:bg-[#0d0703]/75 focus-visible:border-[#e8c877]"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#d6ae67]/60 bg-[#d6ae67]/10 text-[#e8c877] transition group-hover:bg-[#d6ae67]/25">
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-cinzel text-[11px] font-bold uppercase tracking-[.2em] text-[#c9b48f]">{item.label}</span>
                  <span className="mt-1 block break-all font-cinzel text-xl font-bold text-[#ecd08a]">{item.value}</span>
                </span>
                <span className="font-cinzel text-[11px] font-bold uppercase tracking-widest text-[#d6ae67] transition group-hover:translate-x-1">{item.action} →</span>
              </a>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

import Navbar from '../components/Navbar.jsx'
import assetMap from '../story/cloudinaryAssetMap.json'
import scrollImage from '../assets/website/scroll.webp'

const backgroundVideo = assetMap['assets/home-page-bg.mp4']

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
      <div className="relative w-full max-w-[825px] min-h-[680px] bg-[#321d0b] px-[22px] pb-[70px]">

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
          <h2 className="m-0 mb-2 text-[31px] font-bold leading-none">
            Reach the team
          </h2>
          <p className="m-0 mb-8 text-[17px] font-bold leading-[1.45] text-[#c39c62]">
            Questions about Hopeless Opus? Contact us directly —
            we&apos;ll get back to you ASAP.
          </p>

          <div className="flex flex-col gap-4 text-left">
            <a
              href="tel:999xxxxxx"
              className="flex items-center justify-between rounded-[7px] bg-[#554432] px-5 py-4 text-[#ead7b5] no-underline transition duration-200 hover:brightness-110"
            >
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-[.2em] text-[#d4c0a0]">Contact Us · Viraj</span>
                <span className="mt-1 block text-xl font-bold">999xxxxxx</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#d4c0a0]">Call</span>
            </a>

            <a
              href="tel:999xxxxx"
              className="flex items-center justify-between rounded-[7px] bg-[#554432] px-5 py-4 text-[#ead7b5] no-underline transition duration-200 hover:brightness-110"
            >
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-[.2em] text-[#d4c0a0]">Contact Us · Sumeet</span>
                <span className="mt-1 block text-xl font-bold">999xxxxx</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#d4c0a0]">Call</span>
            </a>

            <a
              href="mailto:jobelessopus@acumen.com"
              className="flex items-center justify-between rounded-[7px] bg-[#554432] px-5 py-4 text-[#ead7b5] no-underline transition duration-200 hover:brightness-110"
            >
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-[.2em] text-[#d4c0a0]">Email</span>
                <span className="mt-1 block break-all text-xl font-bold">jobelessopus@acumen.com</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#d4c0a0]">Mail</span>
            </a>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

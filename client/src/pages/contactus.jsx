import Navbar from '../components/Navbar.jsx'
import assetMap from '../story/cloudinaryAssetMap.json'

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

        {/* Title */}
        <div className="flex justify-center">
          <div className="relative flex h-[112px] w-[360px] items-center justify-center px-[20px]">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 z-10 w-[28px] rounded-[45%] bg-[linear-gradient(90deg,#5a260b,#9d5920_13%,#d49a4d_45%,#8b4718_78%,#482007)] shadow-[inset_3px_0_3px_rgba(42,15,3,0.65),inset_-3px_0_4px_rgba(54,20,4,0.65),0_3px_4px_rgba(0,0,0,0.45)] before:absolute before:-top-1 before:left-1/2 before:h-[7px] before:w-[22px] before:-translate-x-1/2 before:rounded-full before:bg-[#64300c] before:shadow-[0_103px_0_#64300c]"
            />
            <span
              aria-hidden="true"
              className="absolute inset-y-0 right-0 z-10 w-[28px] rounded-[45%] bg-[linear-gradient(90deg,#482007,#8b4718_22%,#d49a4d_55%,#9d5920_87%,#5a260b)] shadow-[inset_3px_0_4px_rgba(54,20,4,0.65),inset_-3px_0_3px_rgba(42,15,3,0.65),0_3px_4px_rgba(0,0,0,0.45)] before:absolute before:-top-1 before:left-1/2 before:h-[7px] before:w-[22px] before:-translate-x-1/2 before:rounded-full before:bg-[#64300c] before:shadow-[0_103px_0_#64300c]"
            />
            <div
            className="
              h-[104px] w-full
              flex items-center justify-center
              bg-[linear-gradient(90deg,#c18a45,#f2d78f_8%,#f8e4a5_50%,#f2d78f_92%,#c18a45)]
              text-[42px] font-bold tracking-[-1px] text-[#090806]
              shadow-[0_5px_10px_rgba(0,0,0,0.5)]
              [clip-path:polygon(1%_2%,4%_0,8%_2%,13%_0,18%_2%,24%_0,30%_2%,38%_0,46%_2%,54%_0,62%_2%,70%_0,78%_2%,86%_0,94%_2%,99%_0,98%_98%,94%_100%,88%_98%,80%_100%,72%_98%,64%_100%,56%_98%,48%_100%,40%_98%,32%_100%,24%_98%,16%_100%,8%_98%,2%_100%)]
            "
          >
            CONTACT US
          </div>
          </div>
        </div>

        {/* Contact details */}
        <div className="mx-auto mt-[60px] max-w-[560px] text-center text-[#d9b87d]">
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

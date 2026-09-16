import backgroundVideo from '../assets/home-page-bg.mp4'
import Navbar from '../components/Navbar.jsx'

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

        {/* Home Button */}
        <a
          href="/"
          className="
            absolute top-5 right-5
            border-2 border-[#965d19]
            bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)]
            px-5 py-2
            text-lg text-[#e8b65c]
            no-underline
            shadow-[inset_0_0_0_2px_#ab6d22,0_2px_8px_#160901]
            outline outline-1 outline-[#351b08]
            transition duration-200
            hover:brightness-125
          "
        >
          HOME
        </a>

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

        {/* Main Content */}
        <div className="flex items-start gap-5 mt-[60px]">

          {/* Left Panel */}
          <div
            className="
              h-[370px]
              flex-[1_1_52%]
              bg-[#403022]
              bg-[repeating-linear-gradient(135deg,rgba(20,12,7,0.18)_0px,rgba(20,12,7,0.18)_2px,transparent_2px,transparent_9px)]
              shadow-[inset_0_0_15px_rgba(0,0,0,0.12)]
            "
          />

          {/* Form Section */}
          <div className="flex-[1_1_48%] text-[#d9b87d]">

            <h2 className="m-0 mb-2 text-[31px] leading-none font-bold text-[#d9b87d]">
              Get In Touch
            </h2>

            <p className="m-0 mb-7 text-[17px] font-bold leading-[1.45] text-[#c39c62]">
              Have any questions or issues that you want to
              <br />
              bring to our attention? Feel free to drop us a
              <br />
              message here, and we'll get back to you ASAP.
            </p>

            <div className="flex flex-col gap-[13px]">

              {/* Email */}
              <input
                type="email"
                placeholder="Your Email"
                className="
                  box-border
                  h-[30px] w-full
                  rounded-[7px]
                  border-none
                  bg-[#554432]
                  px-[10px]
                  text-[11px] font-bold text-[#ead7b5]
                  outline-none
                  placeholder:text-[#d4c0a0]
                  placeholder:opacity-100
                "
              />

              {/* Name */}
              <input
                type="text"
                placeholder="Your Name"
                className="
                  box-border
                  h-[38px] w-full
                  rounded-[7px]
                  border-none
                  bg-[#554432]
                  px-[10px]
                  text-[11px] font-bold text-[#ead7b5]
                  outline-none
                  placeholder:text-[#d4c0a0]
                  placeholder:opacity-100
                "
              />

              {/* Message */}
              <textarea
                placeholder="Your Message"
                className="
                  box-border
                  h-[97px] w-full
                  resize-none
                  rounded-[7px]
                  border-none
                  bg-[#554432]
                  px-[10px] py-3
                  text-[11px] font-bold text-[#ead7b5]
                  outline-none
                  placeholder:text-[#d4c0a0]
                  placeholder:opacity-100
                "
              />

              {/* Send */}
              <div className="flex justify-center mt-[7px]">
                <div className="relative flex h-[50px] w-[140px] items-center justify-center px-[10px]">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 z-10 w-[13px] rounded-[45%] bg-[linear-gradient(90deg,#5a260b,#c8893d_50%,#6a2d0d)] shadow-[inset_2px_0_2px_rgba(42,15,3,0.6),0_2px_3px_rgba(0,0,0,0.4)] before:absolute before:-top-[2px] before:left-1/2 before:h-[4px] before:w-[11px] before:-translate-x-1/2 before:rounded-full before:bg-[#64300c] before:shadow-[0_46px_0_#64300c]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 z-10 w-[13px] rounded-[45%] bg-[linear-gradient(90deg,#6a2d0d,#c8893d_50%,#5a260b)] shadow-[inset_-2px_0_2px_rgba(42,15,3,0.6),0_2px_3px_rgba(0,0,0,0.4)] before:absolute before:-top-[2px] before:left-1/2 before:h-[4px] before:w-[11px] before:-translate-x-1/2 before:rounded-full before:bg-[#64300c] before:shadow-[0_46px_0_#64300c]"
                  />
                  <button
                    type="button"
                    className="
                    h-[43px] w-full
                    cursor-pointer
                    border-none
                    bg-[linear-gradient(90deg,#b87836,#f2d58b_10%,#f7e3a2_50%,#f2d58b_90%,#b87836)]
                    text-[17px] font-bold text-[#33200e]
                    shadow-[0_3px_5px_rgba(0,0,0,0.4)]
                    [clip-path:polygon(2%_2%,10%_0,18%_2%,28%_0,38%_2%,48%_0,58%_2%,68%_0,78%_2%,88%_0,98%_2%,98%_98%,88%_100%,78%_98%,68%_100%,58%_98%,48%_100%,38%_98%,28%_100%,18%_98%,8%_100%,2%_98%)]
                    transition duration-200
                    hover:brightness-110
                    "
                  >
                    SEND
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

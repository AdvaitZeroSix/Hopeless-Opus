import React from "react";

export default function ContactUs() {
  return (
    <div className="min-h-screen bg-[#1d1c1b] flex items-center justify-center p-10 font-serif">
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
          <div
            className="
              w-[315px] h-[112px]
              flex items-center justify-center
              bg-[linear-gradient(90deg,#c18a45,#f2d78f_8%,#f8e4a5_50%,#f2d78f_92%,#c18a45)]
              text-[42px] font-bold tracking-[-1px] text-[#090806]
              shadow-[0_5px_10px_rgba(0,0,0,0.5)]
              [clip-path:polygon(4%_0,96%_0,98%_5%,97%_95%,94%_100%,6%_100%,3%_96%,4%_5%)]
            "
          >
            CONTACT US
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
                <button
                  type="button"
                  className="
                    h-[40px] w-[128px]
                    cursor-pointer
                    border-none
                    bg-[linear-gradient(90deg,#b87836,#f2d58b_10%,#f7e3a2_50%,#f2d58b_90%,#b87836)]
                    text-[17px] font-bold text-[#33200e]
                    shadow-[0_3px_5px_rgba(0,0,0,0.4)]
                    [clip-path:polygon(5%_0,95%_0,100%_12%,97%_90%,93%_100%,7%_100%,3%_90%,0_12%)]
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
  );
}
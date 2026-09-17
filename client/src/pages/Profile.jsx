import React, { useState,useEffect } from "react";
import Navbar from '../components/Navbar';
import { logout } from '../lib/api';

// Make sure your image import is here!
import hoLogo from '../assets/ho_logo.png'; 

export default function Profile() {
  const [profileData, setProfileData] = useState(null);
  
  const [rank, setRank] = useState(10);

useEffect(() => {
  try {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setProfileData(JSON.parse(storedUser));
    } else {
      window.location.href = '/login';
    }
  } catch (error) {
    console.error('Failed to load user:', error);
    window.location.href = '/login';
  }
  }, []);

  async function handleLogout() {
    await logout();
    window.location.href = '/';
  }


  const concaveMask = {
    WebkitMaskImage: `
      radial-gradient(circle 24px at 0 0, transparent 24px, black 25px),
      radial-gradient(circle 24px at 100% 0, transparent 24px, black 25px),
      radial-gradient(circle 24px at 0 100%, transparent 24px, black 25px),
      radial-gradient(circle 24px at 100% 100%, transparent 24px, black 25px)
    `,
    WebkitMaskPosition: 'top left, top right, bottom left, bottom right',
    WebkitMaskSize: '51% 51%',
    WebkitMaskRepeat: 'no-repeat',
    maskImage: `
      radial-gradient(circle 24px at 0 0, transparent 24px, black 25px),
      radial-gradient(circle 24px at 100% 0, transparent 24px, black 25px),
      radial-gradient(circle 24px at 0 100%, transparent 24px, black 25px),
      radial-gradient(circle 24px at 100% 100%, transparent 24px, black 25px)
    `,
    maskPosition: 'top left, top right, bottom left, bottom right',
    maskSize: '51% 51%',
    maskRepeat: 'no-repeat',
  };

  if (!profileData) {
    return (
      <div className="h-screen w-full bg-[#331F11] flex items-center justify-center font-serif text-[#f3ebdc] overflow-hidden">
        <p className="text-xl tracking-widest animate-pulse">Loading parchment...</p>
      </div>
    );
  }

  return (
    /* 
      1. Wrapped everything in a single h-screen flex-col container.
      2. Added overflow-hidden to the absolute root of this page.
    */
    <div className="h-screen w-full flex flex-col bg-[#331F11] overflow-hidden">
      <Navbar />
      
      {/* Changed h-screen to flex-1 so it dynamically fills remaining space below navbar without overflowing */}
      <div className="flex-1 w-full overflow-hidden font-serif px-4 sm:px-6 relative flex justify-center items-center">
        
        <div className="w-full max-w-6xl mx-auto drop-shadow-[0_0_3px_#1a0f08] drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
          
          <div 
            className="bg-[#f3ebdc] p-[6px] relative"
            style={concaveMask}
          >
            
            <div className="border border-[#331F11] outline outline-[1px] outline-offset-[4px] outline-[#331F11] rounded-xl p-8 md:p-10 relative flex flex-col gap-8 m-3 bg-[#f3ebdc]">
              
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 text-3xl text-[#331F11] bg-[#f3ebdc] px-2 z-10">⚜</div>
              <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 text-3xl text-[#331F11] bg-[#f3ebdc] px-2 z-10">⚜</div>
              {/* Logout Button - Top Right */}
              <button
                onClick={handleLogout}
                className="absolute top-4 right-4 px-6 py-3 bg-[#331F11] text-[#f3ebdc] text-lg font-bold rounded-lg border-2 border-[#c5a059] hover:bg-[#4a2d1a] hover:scale-105 transition-all duration-200 shadow-lg"
              >
                Logout
              </button>

              <div className="text-center md:text-left md:w-1/2 mt-2">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-[#331F11] uppercase font-['Cinzel'] tracking-wider">
                  {profileData.teamId}
                </h1>
                <div className="flex items-center justify-center md:justify-start gap-2 mt-4 text-[#c5a059]">
                  <span className="text-xl">⤙</span>
                  <div className="h-[2px] bg-[#c5a059] w-48 md:w-64"></div>
                  <span className="text-xl">⤚</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] gap-8 lg:gap-12 items-center">
                
                <div className="flex justify-center items-center relative">
                  <div className="w-64 h-64 md:w-72 md:h-72 rounded-full border-[3px] border-[#c5a059] p-3 relative flex items-center justify-center bg-[#e3dac7] shadow-inner drop-shadow-md">
                    <div className="absolute inset-3 rounded-full border-2 border-dashed border-[#c5a059]/70"></div>
                    <img 
                      src={hoLogo} 
                      alt="Team Logo" 
                      className="w-48 h-48 md:w-56 md:h-56 object-contain z-10 drop-shadow-lg" 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-5">
                  <div>
                    <label className="block text-2xl md:text-3xl text-[#331F11] mb-1 font-bold">Full Name</label>
                    <div className="w-full bg-[#e3dac7] h-12 md:h-14 px-6 flex items-center rounded-md text-[#331F11] shadow-inner text-xl md:text-2xl">
                      {profileData.teamLeader.name}
                    </div>
                  </div>
                  <div>
                    <label className="block text-2xl md:text-3xl text-[#331F11] mb-1 font-bold">Email</label>
                    <div className="w-full bg-[#e3dac7] h-12 md:h-14 px-6 flex items-center rounded-md text-[#331F11] shadow-inner text-xl md:text-2xl overflow-hidden whitespace-nowrap text-ellipsis">
                      {profileData.teamLeader.email}
                    </div>
                  </div>
                  <div>
                    <label className="block text-2xl md:text-3xl text-[#331F11] mb-1 font-bold">Registration Id</label>
                    <div className="w-full bg-[#e3dac7] h-12 md:h-14 px-6 flex items-center rounded-md text-[#331F11] shadow-inner text-xl md:text-2xl">
                      {profileData.teamLeader.registrationNumber}
                    </div>
                  </div>
                  <div>
                    <label className="block text-2xl md:text-3xl text-[#331F11] mb-1 font-bold">Phone No</label>
                    <div className="w-full bg-[#e3dac7] h-12 md:h-14 px-6 flex items-center rounded-md text-[#331F11] shadow-inner text-xl md:text-2xl">
                      {profileData.teamLeader.phone}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mt-4 mb-4">
                <div className="border border-[#331F11] rounded-xl p-6 md:p-8 flex flex-col items-center justify-center relative bg-[#f3ebdc]">
                  <div className="absolute top-1/2 -translate-y-1/2 -left-4 text-xl text-[#331F11] bg-[#f3ebdc] py-2">✥</div>
                  <div className="absolute top-1/2 -translate-y-1/2 -right-4 text-xl text-[#331F11] bg-[#f3ebdc] py-2">✥</div>
                  <h3 className="text-2xl md:text-3xl text-[#331F11] mb-2 font-['Cinzel'] font-bold">Rank</h3>
                  <p className="text-5xl md:text-6xl font-bold text-[#331F11]">#{rank !== null ? rank : "N/A"}</p>
                </div>

                <div className="border border-[#331F11] rounded-xl p-6 md:p-8 flex flex-col items-center justify-center relative bg-[#f3ebdc]">
                  <div className="absolute top-1/2 -translate-y-1/2 -left-4 text-xl text-[#331F11] bg-[#f3ebdc] py-2">✥</div>
                  <div className="absolute top-1/2 -translate-y-1/2 -right-4 text-xl text-[#331F11] bg-[#f3ebdc] py-2">✥</div>
                  <h3 className="text-2xl md:text-3xl text-[#331F11] mb-2 font-['Cinzel'] font-bold">Points scored</h3>
                  <p className="text-5xl md:text-6xl font-bold text-[#331F11]">{profileData.points}</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
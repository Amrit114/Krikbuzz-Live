import React from 'react';

export default function StadiumHeroBanner({ children }) {
  return (
    <section
      className="relative overflow-hidden rounded-xl border border-[#223044]/70 px-5 py-8 sm:px-8 sm:py-10"
      style={{
        background:
          'linear-gradient(120deg, rgba(13,20,36,0.58) 0%, rgba(13,20,36,0.30) 65%, rgba(13,20,36,0.18) 100%)',
      }}
    >
      <div className="relative z-10 max-w-2xl">{children}</div>
    </section>
  );
}

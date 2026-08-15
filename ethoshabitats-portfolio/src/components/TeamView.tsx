"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight, X } from "lucide-react";
import gsap from "gsap";
import { useFocusTrap } from "@/lib/useFocusTrap";
import SketchFrame from "./SketchFrame";

interface TeamViewProps {
  onClose: () => void;
}

const profiles = [
  {
    name: "Ar. Sidhardh Baji",
    role: "Founder & Chief Architect",
    photo: "/images/team/sidhardh-baji.jpg",
    index: "01",
    bio: [
      "Meet Sidhardh Baji, the founder and chief architect of our company! Sid is a design maverick who creates practical, sustainable, and innovative spaces that leave a lasting impression.",
      "At our company, we believe in collaboration and work closely with our clients to deliver designs that exceed their wildest dreams. Sid's commitment to staying up-to-date with the latest industry trends means our clients always receive cutting-edge designs that are ahead of the curve.",
      "Sidhardh Baji holds a bachelor's degree in architecture from the Mcgan's Ooty School of Architecture. He's worked on projects for IIT Cube and SIPCOT Industrial Park in Chennai, as well as Daman and Diu renovation at Naida Cave. Sid's passion for design started early, and he was already working at Edifice while he was still a student.",
      "But Sid isn't all work and no play! When he's not designing spaces that make people's jaws drop, you can find him hiking in the great outdoors, exploring new restaurants, and getting lost in a good cinema or a book.",
    ],
  },
  {
    name: "Krishna Raj",
    role: "Business Management",
    photo: "/images/team/krishna-raj.jpg",
    index: "02",
    bio: [
      "Meet Krishna Raj, a business management maven with a flair for fun! With killer skills in strategic planning, project management, and business development, Krishna is an expert at getting things done.",
      "But what sets him apart is his ability to think creatively and build strong relationships with clients and team members. As a leader, he's all about coaching and developing his team to greatness. When he's not slaying in the business world, Krishna loves making a positive impact in his community.",
    ],
  },
];

export default function TeamView({ onClose }: TeamViewProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    const lenis = (
      window as typeof window & {
        lenis?: { stop: () => void; start: () => void };
      }
    ).lenis;
    lenis?.stop();

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // Animate only the scrolling panel — never the background layer.
      // A transform on an ancestor would break position:fixed for ::before.
      tl.fromTo(
        panelRef.current,
        { y: "100%", opacity: 0.85 },
        { y: "0%", opacity: 1, duration: 1.15, ease: "power4.out" },
      );

      tl.fromTo(
        ".team-animate",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.07,
          ease: "power3.out",
        },
        "-=0.55",
      );

      tl.fromTo(
        ".team-hero-media",
        { scale: 1.08, opacity: 0.6 },
        { scale: 1, opacity: 1, duration: 1.35, ease: "power3.out" },
        "-=0.85",
      );

      tl.fromTo(
        ".team-portrait",
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
        },
        "-=0.7",
      );
    }, shellRef);

    return () => {
      document.body.style.overflow = "";
      lenis?.start();
      ctx.revert();
    };
  }, []);

  const handleClose = () => {
    gsap.to(panelRef.current, {
      y: "100%",
      opacity: 0.85,
      duration: 0.8,
      ease: "power4.inOut",
      onComplete: onClose,
    });
  };

  useFocusTrap(panelRef, true, handleClose);

  return (
    <div
      ref={shellRef}
      // `100dvh` rather than `h-screen`: on iOS Safari and Chrome Android the
      // static viewport height leaves the last band of the panel underneath
      // the collapsing address bar, so the footer could never be scrolled to.
      className="fixed inset-x-0 top-0 z-50 h-[100dvh] w-full text-black selection:bg-[#C2A478] selection:text-black"
    >
      {/* Stays viewport-fixed while the panel scrolls / animates */}
      <div className="website-background pointer-events-none absolute inset-0" aria-hidden />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="The partners and team"
        tabIndex={-1}
        data-lenis-prevent
        className="relative z-10 h-full w-full overflow-y-auto overscroll-contain"
      >
      <div className="relative min-h-full flex flex-col px-6 md:px-12 lg:px-20 pb-10">
        <div className="max-w-[92rem] mx-auto w-full flex-1">
          {/* Masthead — architectural title sheet (scrolls with content) */}
          <header className="team-animate pt-6 md:pt-10 pb-12 md:pb-16">
            <div className="relative border border-black/15 bg-white/40">
              <SketchFrame
                color="rgba(0,0,0,0.22)"
                cornerSize={18}
                cornerInset={7}
              />

              {/* Top meta row */}
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between px-5 md:px-8 py-4 border-b border-black/10">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Back to projects"
                    className="relative h-20 w-[200px] md:h-24 md:w-[248px] shrink-0 overflow-visible bg-transparent rounded-sm transition-opacity hover:opacity-80"
                  >
                    <SketchFrame
                      showBorder={false}
                      color="rgba(194,164,120,0.55)"
                      cornerSize={12}
                      cornerInset={3}
                    />
                    <Image
                      src="/ethos-logo-clear.png"
                      alt="ĒTHOS HABITATS"
                      fill
                      priority
                      className="object-contain object-center p-1 pointer-events-none"
                      sizes="248px"
                    />
                  </button>
                  <span className="hidden sm:block w-px h-8 bg-black/15" aria-hidden />
                  <span className="text-[10px] font-bold tracking-[0.22em] text-black/35 uppercase">
                    Sheet 02 / Partners
                  </span>
                  <span className="text-[10px] font-bold tracking-[0.22em] text-black/35 uppercase">
                    Est. Studio
                  </span>
                </div>

                <button
                  onClick={handleClose}
                  className="group self-start sm:self-auto inline-flex items-center gap-3 border border-black/15 px-3.5 py-2 text-black/50 hover:text-black hover:border-black/40 transition-colors duration-300 rounded-sm"
                >
                  <span className="text-[10px] font-bold tracking-[0.22em] uppercase">
                    Close
                  </span>
                  <span className="relative flex h-6 w-6 items-center justify-center border border-current/30 group-hover:bg-black group-hover:text-white group-hover:border-black transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>

              {/* Title block */}
              <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 px-5 md:px-8 py-10 md:py-14">
                <div className="lg:col-span-8 space-y-8">
                  <div className="flex items-start gap-4 md:gap-6">
                    <div
                      className="team-animate hidden md:flex flex-col items-center gap-3 pt-3 shrink-0"
                      aria-hidden
                    >
                      <span className="text-[10px] font-bold tracking-[0.28em] text-black/30 uppercase">
                        01
                      </span>
                      <span className="w-px h-24 bg-gradient-to-b from-black/30 via-black/10 to-transparent" />
                    </div>

                    <div className="space-y-5 min-w-0">
                      <p className="team-animate text-[10px] font-bold tracking-[0.35em] text-black/40 uppercase">
                        The partners behind the practice
                      </p>
                      <h2 className="team-animate font-sans font-black tracking-[-0.045em] leading-[0.88] text-black uppercase text-[clamp(3.25rem,10vw,8rem)]">
                        Our
                        <br />
                        <span className="relative inline-block">
                          Team
                          <span className="text-[#C2A478]">.</span>
                          <span
                            className="pointer-events-none absolute -bottom-2 left-0 right-0 h-[3px] bg-[#C2A478]/80"
                            aria-hidden
                          />
                        </span>
                      </h2>
                    </div>
                  </div>

                  <div className="team-animate flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
                    <div className="flex items-center gap-3">
                      <span className="h-[2px] w-10 bg-[#C2A478]" aria-hidden />
                      <span className="text-[10px] font-bold tracking-[0.26em] text-black/45 uppercase">
                        Architecture
                      </span>
                    </div>
                    <span className="text-[10px] font-bold tracking-[0.26em] text-black/25 uppercase">
                      Strategy
                    </span>
                    <span className="text-[10px] font-bold tracking-[0.26em] text-black/25 uppercase">
                      Place-making
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-8 lg:border-l lg:border-black/10 lg:pl-8">
                  <p className="team-animate font-serif text-base md:text-lg text-black/70 leading-relaxed">
                    A small studio built on trust, craft, and shared curiosity —
                    shaping spaces that feel permanent, considered, and quietly
                    human.
                  </p>

                  <dl className="team-animate grid grid-cols-3 gap-4 border-t border-black/10 pt-6">
                    <div>
                      <dt className="text-[9px] font-bold tracking-[0.22em] text-black/35 uppercase mb-1.5">
                        Partners
                      </dt>
                      <dd className="font-sans font-black text-2xl tracking-tight text-black">
                        02
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[9px] font-bold tracking-[0.22em] text-black/35 uppercase mb-1.5">
                        Focus
                      </dt>
                      <dd className="font-sans font-black text-sm md:text-base tracking-tight text-black uppercase leading-snug">
                        Built
                        <br />
                        form
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[9px] font-bold tracking-[0.22em] text-black/35 uppercase mb-1.5">
                        Based
                      </dt>
                      <dd className="font-sans font-black text-sm md:text-base tracking-tight text-black uppercase leading-snug">
                        Studio
                        <br />
                        practice
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Bottom index strip */}
              <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 md:px-8 py-3.5 border-t border-black/10 bg-black/[0.02]">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-bold tracking-[0.2em] text-black/40 uppercase">
                  <span>
                    <span className="text-[#C2A478]">01</span> Sidhardh Baji
                  </span>
                  <span>
                    <span className="text-[#C2A478]">02</span> Krishna Raj
                  </span>
                </div>
                <span className="text-[10px] font-bold tracking-[0.22em] text-black/30 uppercase">
                  Scroll for profiles ↓
                </span>
              </div>
            </div>
          </header>

          {/* Collaboration hero */}
          <section className="team-animate mb-20 md:mb-28">
            <div className="relative group">
              <div className="relative w-full max-w-5xl mx-auto aspect-[3/2] overflow-hidden bg-[#EDEDEA]">
                <SketchFrame
                  color="rgba(0,0,0,0.18)"
                  cornerSize={16}
                  cornerInset={6}
                />
                <div className="absolute inset-[1px] overflow-hidden">
                  <Image
                    src="/images/team/team-collaboration.png"
                    alt="Sidhardh Baji and Krishna Raj reviewing a sketch together at the studio"
                    fill
                    priority
                    className="team-hero-media object-cover object-center transition-transform duration-[1.4s] ease-out group-hover:scale-[1.03]"
                    sizes="(max-width: 1024px) 100vw, 64rem"
                  />
                </div>
              </div>
              <div className="mt-5 max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-black/10 pb-5">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.28em] text-[#C2A478] uppercase mb-1.5">
                    Studio Moments
                  </p>
                  <p className="font-serif text-sm md:text-base text-black/65">
                    Sidhardh Baji &amp; Krishna Raj — in conversation over the
                    drawing board
                  </p>
                </div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-black/30 uppercase">
                  Ethos Habitats / 2026
                </p>
              </div>
            </div>
          </section>

          {/* Profiles */}
          <section className="space-y-24 md:space-y-32 mb-24 md:mb-32">
            {profiles.map((p, i) => {
              const reversed = i % 2 === 1;
              return (
                <article
                  key={p.name}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start ${
                    reversed ? "lg:[&>*:first-child]:order-2" : ""
                  }`}
                >
                  <div
                    className={`team-portrait lg:col-span-5 ${
                      reversed ? "lg:pl-6" : "lg:pr-6"
                    }`}
                  >
                    <div className="relative max-w-md mx-auto lg:mx-0">
                      <span className="absolute -top-5 left-0 z-10 text-[10px] font-bold tracking-[0.35em] text-black/30 uppercase">
                        {p.index}
                      </span>
                      <div className="relative aspect-[3/4] overflow-hidden bg-[#EDEDEA] group/photo">
                        <SketchFrame
                          color="rgba(0,0,0,0.2)"
                          cornerSize={14}
                          cornerInset={5}
                        />
                        <div className="absolute inset-[1px] overflow-hidden">
                          <Image
                            src={p.photo}
                            alt={p.name}
                            fill
                            className="object-cover transition-transform duration-[1.2s] ease-out group-hover/photo:scale-[1.04]"
                            sizes="(max-width: 1024px) 90vw, 420px"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`team-animate lg:col-span-7 space-y-6 ${
                      reversed ? "lg:pr-4" : "lg:pl-4"
                    } ${reversed ? "lg:pt-10" : "lg:pt-16"}`}
                  >
                    <div className="space-y-3 border-b border-black/10 pb-6">
                      <h3 className="font-sans font-black text-2xl md:text-4xl text-black uppercase tracking-[-0.03em] leading-none">
                        {p.name}
                      </h3>
                      <span className="inline-block text-[10px] font-bold tracking-[0.28em] text-[#C2A478] uppercase">
                        {p.role}
                      </span>
                    </div>
                    <div className="space-y-4 max-w-xl">
                      {p.bio.map((paragraph, pi) => (
                        <p
                          key={pi}
                          className={`leading-relaxed ${
                            pi === 0
                              ? "font-serif text-base md:text-lg text-black/75"
                              : "font-serif text-sm md:text-[15px] text-black/60"
                          }`}
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Collaborators */}
          <section className="team-animate mb-20 md:mb-28 border-y border-black/10 py-10 md:py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
              <div className="md:col-span-3">
                <h3 className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C2A478] uppercase">
                  Collaborators
                </h3>
              </div>
              <div className="md:col-span-9 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3">
                <p className="font-sans font-black text-xl md:text-3xl uppercase tracking-tight text-black">
                  Earthscape studio
                </p>
                <p className="font-serif text-sm text-black/45">
                  Landscape &amp; environmental design partners
                </p>
              </div>
            </div>
          </section>

          {/* Employment */}
          <section className="team-animate mb-16 md:mb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
              <div className="lg:col-span-4 space-y-5">
                <h3 className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C2A478] uppercase">
                  Employment
                </h3>
                <h4 className="font-sans font-black text-3xl md:text-4xl uppercase tracking-[-0.03em] leading-none text-black">
                  Join
                  <br />
                  the studio<span className="text-[#C2A478]">.</span>
                </h4>
                <p className="font-serif text-sm md:text-base text-black/60 leading-relaxed max-w-xs">
                  We are always looking for (more) creative talent to join our
                  team.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
                <div className="relative p-6 md:p-8 space-y-5 border border-black/10 bg-white/50">
                  <SketchFrame
                    color="rgba(0,0,0,0.14)"
                    cornerSize={12}
                    cornerInset={4}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <h5 className="font-sans font-black text-sm text-black uppercase tracking-[0.12em]">
                      Intern
                    </h5>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-black/30 uppercase">
                      Open
                    </span>
                  </div>
                  <p className="font-serif text-sm text-black/65 leading-relaxed">
                    We receive a large number of applications for Internship. We
                    are a small office and will not be able to reply
                    immediately. Once you are shortlisted you will receive a
                    mail from us for an interview. Do note only shortlisted
                    candidates will receive a reply mail. We are genuinely sorry
                    for not replying to every single one of you.
                  </p>
                  <p className="font-serif text-xs text-black/45 leading-relaxed italic">
                    Note: Do not send printed matter or original work. We cannot
                    be responsible for nor can we return original work.
                  </p>
                  <a
                    href="mailto:info@ethoshabitats.com"
                    className="group inline-flex items-center gap-2 pt-1 text-[11px] font-bold tracking-[0.18em] uppercase text-black hover:text-[#C2A478] transition-colors"
                  >
                    Apply via email
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>

                <div className="relative p-6 md:p-8 space-y-5 border border-black/10 bg-white/50">
                  <SketchFrame
                    color="rgba(0,0,0,0.14)"
                    cornerSize={12}
                    cornerInset={4}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <h5 className="font-sans font-black text-sm text-black uppercase tracking-[0.12em]">
                      Work
                    </h5>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-black/30 uppercase">
                      Rolling
                    </span>
                  </div>
                  <p className="font-serif text-sm text-black/65 leading-relaxed">
                    If you think you can produce your best under pressure in a
                    chaotic environment, please send us a cover letter, resume
                    and work samples as PDF documents (not more than 5mb).
                  </p>
                  <p className="font-serif text-sm text-black/55 leading-relaxed">
                    Architects, please apply with selected projects that show
                    how you think — not only what you finish.
                  </p>
                  <a
                    href="mailto:info@ethoshabitats.com"
                    className="group inline-flex items-center gap-2 pt-1 text-[11px] font-bold tracking-[0.18em] uppercase text-black hover:text-[#C2A478] transition-colors"
                  >
                    Apply via email
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer className="team-animate pt-8 text-left text-[9px] tracking-[0.25em] text-black/25 uppercase border-t border-black/10 max-w-[92rem] mx-auto w-full">
          ethoshabitats Team © 2026. All Rights Reserved.
        </footer>
      </div>
      </div>
    </div>
  );
}

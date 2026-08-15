"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Mail, MapPin, Navigation, Phone, Send, X } from "lucide-react";
import gsap from "gsap";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { submitContactMessage } from "@/lib/api-client";
import SketchFrame from "./SketchFrame";

interface ContactViewProps {
  onClose: () => void;
}

const ADDRESS =
  "No.240/1A, Rohini Flats, Anna Nagar West, Thirumangalam, Chennai-600101.";
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;
const PHONES = [
  { label: "+91-6374042823", href: "tel:+916374042823" },
  { label: "+91-8667037759", href: "tel:+918667037759" },
  { label: "04435912677", href: "tel:+914435912677" },
];

export default function ContactView({ onClose }: ContactViewProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");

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
      tl.fromTo(
        panelRef.current,
        { y: "100%", opacity: 0.85 },
        { y: "0%", opacity: 1, duration: 1.15, ease: "power4.out" },
      );
      tl.fromTo(
        ".contact-animate",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.08,
          ease: "power3.out",
        },
        "-=0.55",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      await submitContactMessage({ name, email, message });
      setStatus("sent");
    } catch (err) {
      setError((err as Error).message);
      setStatus("error");
    }
  };

  return (
    <div
      ref={shellRef}
      className="fixed inset-x-0 top-0 z-50 h-[100dvh] w-full text-black selection:bg-[#C2A478] selection:text-black"
    >
      <div
        className="website-background pointer-events-none absolute inset-0"
        aria-hidden
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Get in touch"
        tabIndex={-1}
        data-lenis-prevent
        className="relative z-10 h-full w-full overflow-y-auto overscroll-contain"
      >
        <div className="relative min-h-full flex flex-col px-6 md:px-12 lg:px-20 pb-10">
          <div className="max-w-[92rem] mx-auto w-full flex-1">
            {/* Masthead — same structure as Team page */}
            <header className="contact-animate pt-6 md:pt-10 pb-12 md:pb-16">
              <div className="relative border border-black/15 bg-white/40">
                <SketchFrame
                  color="rgba(0,0,0,0.22)"
                  cornerSize={18}
                  cornerInset={7}
                />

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
                    <span
                      className="hidden sm:block w-px h-8 bg-black/15"
                      aria-hidden
                    />
                    <span className="text-[10px] font-bold tracking-[0.22em] text-black/35 uppercase">
                      Sheet 03 / Contact
                    </span>
                    <span className="text-[10px] font-bold tracking-[0.22em] text-black/35 uppercase">
                      Chennai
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

                <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 px-5 md:px-8 py-10 md:py-14">
                  <div className="lg:col-span-8 space-y-8">
                    <div className="flex items-start gap-4 md:gap-6">
                      <div
                        className="contact-animate hidden md:flex flex-col items-center gap-3 pt-3 shrink-0"
                        aria-hidden
                      >
                        <span className="text-[10px] font-bold tracking-[0.28em] text-black/30 uppercase">
                          03
                        </span>
                        <span className="w-px h-24 bg-gradient-to-b from-black/30 via-black/10 to-transparent" />
                      </div>

                      <div className="space-y-5 min-w-0">
                        <p className="contact-animate text-[10px] font-bold tracking-[0.35em] text-black/40 uppercase">
                          Reach the studio
                        </p>
                        <h2 className="contact-animate font-sans font-black tracking-[-0.045em] leading-[0.88] text-black uppercase text-[clamp(3rem,9vw,7rem)]">
                          Get In
                          <br />
                          <span className="relative inline-block">
                            Touch
                            <span className="text-[#C2A478]">.</span>
                            <span
                              className="pointer-events-none absolute -bottom-2 left-0 right-0 h-[3px] bg-[#C2A478]/80"
                              aria-hidden
                            />
                          </span>
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex flex-col justify-center lg:border-l lg:border-black/10 lg:pl-8">
                    <p className="contact-animate font-serif text-base md:text-lg text-black/70 leading-relaxed">
                      Ethos Habitats always a genuine and instant reachable
                      customer friendly organization. Send us your requirement —
                      we&apos;ll be ready to help not only technical wise, also
                      from a creative point.
                    </p>
                  </div>
                </div>

                <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 md:px-8 py-3.5 border-t border-black/10 bg-black/[0.02]">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-bold tracking-[0.2em] text-black/40 uppercase">
                    <span>
                      <span className="text-[#C2A478]">Studio</span> Anna Nagar
                      West
                    </span>
                    <span>
                      <span className="text-[#C2A478]">City</span> Chennai
                    </span>
                  </div>
                  <span className="text-[10px] font-bold tracking-[0.22em] text-black/30 uppercase">
                    Details below ↓
                  </span>
                </div>
              </div>
            </header>

            {/* Contact details + form — one sheet so both fit */}
            <section className="pb-16 md:pb-24">
              <div className="contact-animate relative border border-black/15 bg-white/40 overflow-hidden">
                <SketchFrame
                  color="rgba(0,0,0,0.18)"
                  cornerSize={16}
                  cornerInset={6}
                />

                {/* Compact contact strip */}
                <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 md:gap-8 px-5 md:px-8 py-8 border-b border-black/10">
                  <div className="space-y-2.5 sm:col-span-2 xl:col-span-1">
                    <span className="inline-flex items-center gap-2 text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase">
                      <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                      Address
                    </span>
                    <p className="font-serif text-sm text-black/75 leading-relaxed pl-[22px]">
                      {ADDRESS}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <span className="inline-flex items-center gap-2 text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase">
                      <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                      Phone
                    </span>
                    <div className="flex flex-col gap-1 pl-[22px]">
                      {PHONES.map((phone) => (
                        <a
                          key={phone.href}
                          href={phone.href}
                          className="font-sans text-sm font-medium text-black hover:text-[#C2A478] transition-colors"
                        >
                          {phone.label}
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <span className="inline-flex items-center gap-2 text-[9px] font-bold tracking-[0.25em] text-[#C2A478] uppercase">
                      <Mail className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                      Email
                    </span>
                    <a
                      href="mailto:info@ethoshabitats.com"
                      className="block font-sans text-sm font-medium text-black hover:text-[#C2A478] transition-colors break-all pl-[22px]"
                    >
                      info@ethoshabitats.com
                    </a>
                  </div>

                  <div className="flex sm:items-end xl:justify-end">
                    <a
                      href={MAPS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 border border-black/15 px-4 py-2.5 text-[10px] font-bold tracking-[0.18em] uppercase text-black hover:bg-black hover:text-white transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                      Get Directions
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </div>
                </div>

                {/* Form block */}
                <div className="relative px-5 md:px-8 py-8 md:py-10">
                  {status === "sent" ? (
                    <p className="font-serif text-base md:text-lg text-black/80 leading-relaxed max-w-2xl">
                      Thank you — your inquiry has been sent. We&apos;ll be in
                      touch shortly at{" "}
                      <span className="text-black">info@ethoshabitats.com</span>
                      .
                    </p>
                  ) : (
                    <form
                      onSubmit={handleSubmit}
                      className="contact-form space-y-7 max-w-3xl"
                    >
                      <div>
                        <h3 className="font-sans font-black text-sm uppercase tracking-[0.14em] text-black mb-2">
                          Send your requirement
                        </h3>
                        <p className="font-serif text-sm text-black/55 leading-relaxed">
                          Tell us what you need — technical or creative.
                          We&apos;re ready to help.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <label
                          htmlFor="name"
                          className="block space-y-2 border-b border-black/15 pb-2 transition-[border-color] duration-200 focus-within:border-[#C2A478]"
                        >
                          <span className="block text-[9px] font-bold tracking-[0.2em] text-black/30 uppercase">
                            Your Name
                          </span>
                          <input
                            type="text"
                            id="name"
                            name="name"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="contact-field"
                            placeholder="Your name"
                          />
                        </label>
                        <label
                          htmlFor="email"
                          className="block space-y-2 border-b border-black/15 pb-2 transition-[border-color] duration-200 focus-within:border-[#C2A478]"
                        >
                          <span className="block text-[9px] font-bold tracking-[0.2em] text-black/30 uppercase">
                            Your Email
                          </span>
                          <input
                            type="email"
                            id="email"
                            name="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="contact-field"
                            placeholder="you@example.com"
                          />
                        </label>
                      </div>

                      <label
                        htmlFor="message"
                        className="block space-y-2 border-b border-black/15 pb-2 transition-[border-color] duration-200 focus-within:border-[#C2A478]"
                      >
                        <span className="block text-[9px] font-bold tracking-[0.2em] text-black/30 uppercase">
                          Your Requirement
                        </span>
                        <textarea
                          id="message"
                          name="message"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          required
                          rows={3}
                          className="contact-field resize-none"
                          placeholder="Share your project need or idea..."
                        />
                      </label>

                      {status === "error" && (
                        <p className="text-xs text-red-600">{error}</p>
                      )}

                      <button
                        type="submit"
                        disabled={status === "sending"}
                        className="flex items-center space-x-2 border border-black/15 px-6 py-3 rounded-sm hover:bg-black hover:text-white transition-all duration-300 text-xs font-bold tracking-[0.2em] uppercase disabled:opacity-50"
                      >
                        <span>
                          {status === "sending" ? "Sending…" : "Send Message"}
                        </span>
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </section>
          </div>

          <footer className="contact-animate pt-8 text-left text-[9px] tracking-[0.25em] text-black/25 uppercase border-t border-black/10 max-w-[92rem] mx-auto w-full">
            ethoshabitats Studio © 2026. All Rights Reserved.
          </footer>
        </div>
      </div>
    </div>
  );
}

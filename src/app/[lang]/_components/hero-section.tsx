"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface HeroSectionProps {
  title: string;
  titleHighlight?: string;
  subtitle: string;
  cta: string;
  ctaSecondary: string;
  tickerItems: string[];
  lang: string;
}

/* Rotație deterministă per literă — Math.random() în render ar strica hidratarea */
function seededRotate(i: number): number {
  return ((i * 37) % 50) - 25;
}

const GLYPHS = [
  { char: "{ }", className: "top-[10%] left-[4%] text-4xl", up: true },
  { char: "</>", className: "top-[64%] left-[2%] text-2xl", up: false },
  { char: "=>", className: "top-[8%] right-[8%] text-3xl", up: false },
  { char: ";", className: "top-[58%] right-[3%] text-5xl", up: true },
  { char: "()", className: "top-[26%] left-[38%] text-xl", up: true },
  { char: "#", className: "top-[82%] left-[44%] text-2xl", up: false },
  { char: "&&", className: "top-[16%] right-[34%] text-xl", up: true },
  { char: "[]", className: "top-[80%] right-[16%] text-3xl", up: false },
];

const TERMINAL_LINES = [
  "$ pnpm build",
  "✓ Compiled successfully in 2.3s",
  "$ rammer deploy --production",
  "✓ 0 vulnerabilities found",
  "→ Live: rammertech.ro",
];

const TYPE_TICK_MS = 45;
const LOOP_PAUSE_TICKS = 60;

function useTypedLines(enabled: boolean): string[] {
  const [tick, setTick] = useState(0);
  const totalChars = TERMINAL_LINES.reduce((n, l) => n + l.length, 0);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setTick((t) => t + 1), TYPE_TICK_MS);
    return () => clearInterval(id);
  }, [enabled]);

  if (!enabled) return TERMINAL_LINES;

  const progress = tick % (totalChars + LOOP_PAUSE_TICKS);
  let budget = progress;
  const out: string[] = [];
  for (const line of TERMINAL_LINES) {
    if (budget <= 0) break;
    out.push(line.slice(0, budget));
    budget -= line.length;
  }
  return out;
}

/* O linie de headline, spartă în cuvinte + litere animate individual */
function SplitLine({
  text,
  charOffset,
  reduced,
  marked,
}: {
  text: string;
  charOffset: number;
  reduced: boolean;
  marked?: boolean;
}) {
  let charIdx = charOffset;
  const words = text.split(" ").filter(Boolean);
  const inner = words.map((word, wi) => {
    const chars = Array.from(word).map((chr) => {
      const i = charIdx++;
      return (
        <motion.span
          key={i}
          className="inline-block"
          initial={reduced ? false : { y: "1.1em", opacity: 0, rotate: seededRotate(i) }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{
            delay: 0.15 + i * 0.028,
            type: "spring",
            stiffness: 220,
            damping: 14,
          }}
        >
          {chr}
        </motion.span>
      );
    });
    return (
      <span key={wi} className="inline-block whitespace-nowrap">
        {chars}
        {wi < words.length - 1 ? " " : null}
      </span>
    );
  });

  if (marked) {
    return (
      <motion.span
        className="inline-block -rotate-1 rounded-md bg-brand-500 px-[0.18em] pb-[0.06em] pt-[0.02em] text-white shadow-[0_10px_40px_rgba(239,68,68,0.45)]"
        initial={reduced ? false : { scale: 0, rotate: 6 }}
        animate={{ scale: 1, rotate: -1.5 }}
        transition={{ delay: 0.45, type: "spring", stiffness: 260, damping: 15 }}
      >
        {inner}
      </motion.span>
    );
  }
  return <>{inner}</>;
}

/* Bandă înclinată cu viteză reactivă la scroll */
function Ticker({ items, reduced }: { items: string[]; reduced: boolean }) {
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(velocity, { damping: 50, stiffness: 300 });

  useAnimationFrame((_, delta) => {
    if (reduced) return;
    const boost = 1 + Math.min(Math.abs(smoothVelocity.get()) / 900, 4);
    let next = x.get() - (delta / 1000) * 3 * boost;
    if (next <= -50) next += 50;
    x.set(next);
  });

  const xPercent = useMotionTemplate`${x}%`;
  const content = items.join("  ✦  ");

  return (
    <div
      aria-hidden="true"
      className="absolute bottom-3 -left-[2%] w-[104%] -rotate-[1.3deg] overflow-clip bg-white text-brand-700 shadow-[0_8px_30px_rgba(45,8,8,0.45)]"
    >
      <motion.div style={{ x: xPercent }} className="flex w-max">
        {[0, 1].map((dup) => (
          <span
            key={dup}
            className="flex-none whitespace-nowrap py-2.5 pr-8 font-mono text-sm font-bold uppercase tracking-widest"
          >
            {content}
            {"  ✦  "}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export function HeroSection({
  title,
  titleHighlight,
  subtitle,
  cta,
  ctaSecondary,
  tickerItems,
  lang,
}: HeroSectionProps) {
  const reduced = useReducedMotion() ?? false;
  const wrapRef = useRef<HTMLElement>(null);

  /* Sparge H1 la fraza evidențiată: linia 1 = înainte, linia 2 = evidențiat + rest */
  const hlIndex = titleHighlight ? title.indexOf(titleHighlight) : -1;
  const line1 = hlIndex > 0 ? title.slice(0, hlIndex).trim() : title;
  const highlight = hlIndex > 0 && titleHighlight ? titleHighlight : "";
  const line2Rest = hlIndex > 0 && titleHighlight
    ? title.slice(hlIndex + titleHighlight.length).trim()
    : "";

  /* Dezasamblare pe scroll — secțiunea stă pinned cât rulează */
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });
  const line1X = useTransform(scrollYProgress, [0.08, 0.6], ["0%", "-40%"]);
  const line1Opacity = useTransform(scrollYProgress, [0.08, 0.5], [1, 0]);
  const line2X = useTransform(scrollYProgress, [0.08, 0.6], ["0%", "40%"]);
  const copyY = useTransform(scrollYProgress, [0.05, 0.5], [0, -70]);
  const copyOpacity = useTransform(scrollYProgress, [0.05, 0.42], [1, 0]);
  const termScale = useTransform(scrollYProgress, [0, 0.85], [1, 1.16]);
  const termY = useTransform(scrollYProgress, [0, 0.85], [0, -80]);
  const termRotate = useTransform(scrollYProgress, [0, 0.85], [0, -3]);
  const glyphsUpY = useTransform(scrollYProgress, [0, 1], ["0%", "-180%"]);
  const glyphsDownY = useTransform(scrollYProgress, [0, 1], ["0%", "160%"]);
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.7]);

  /* Parallax 3D la mouse pe terminal + glyphs */
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 60, damping: 15 });
  const springY = useSpring(mouseY, { stiffness: 60, damping: 15 });
  const termRotateY = useTransform(springX, [-0.5, 0.5], [7, -7]);
  const termRotateX = useTransform(springY, [-0.5, 0.5], [-5, 5]);
  const glyphShift = useTransform(springX, [-0.5, 0.5], [14, -14]);

  const typedLines = useTypedLines(!reduced);

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - r.left) / r.width - 0.5);
    mouseY.set((e.clientY - r.top) / r.height - 0.5);
  }

  return (
    <section ref={wrapRef} className={reduced ? "relative" : "relative h-[190vh]"}>
      <div
        onMouseMove={onMouseMove}
        className={`${
          reduced ? "relative" : "sticky top-0 min-h-screen"
        } flex flex-col justify-center overflow-clip bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 pb-16 text-white`}
      >
        {/* Fundal: grilă fină + glow + glyphs de cod plutitoare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px]"
        />
        <motion.div
          aria-hidden="true"
          style={reduced ? undefined : { scale: glowScale }}
          className="pointer-events-none absolute -right-[10%] top-[6%] aspect-square w-[55vw] rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.22)_0%,rgba(239,68,68,0.06)_45%,transparent_70%)]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {GLYPHS.map((g, i) => (
            <motion.span
              key={i}
              style={
                reduced
                  ? undefined
                  : { y: g.up ? glyphsUpY : glyphsDownY, x: glyphShift }
              }
              className={`absolute font-mono font-bold text-white/10 ${g.className}`}
              initial={reduced ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.9 + i * 0.07, type: "spring", stiffness: 200, damping: 12 }}
            >
              {g.char}
            </motion.span>
          ))}
        </div>

        <div className="container relative mx-auto grid grid-cols-1 items-center gap-12 px-6 py-20 md:py-24 lg:grid-cols-[6fr_5fr]">
          {/* Copy */}
          <div>
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300"
            >
              Rammer Tech · București
            </motion.p>

            <h1
              aria-label={title}
              className="mt-4 text-4xl font-bold leading-[1.05] tracking-tight md:text-5xl lg:text-6xl"
            >
              <motion.span
                aria-hidden="true"
                style={reduced ? undefined : { x: line1X, opacity: line1Opacity }}
                className="block"
              >
                <SplitLine text={line1} charOffset={0} reduced={reduced} />
              </motion.span>
              {highlight ? (
                <motion.span
                  aria-hidden="true"
                  style={reduced ? undefined : { x: line2X, opacity: line1Opacity }}
                  className="mt-3 block"
                >
                  {" "}
                  <SplitLine
                    text={highlight}
                    charOffset={line1.length}
                    reduced={reduced}
                    marked
                  />
                  {line2Rest ? (
                    <>
                      {" "}
                      <SplitLine
                        text={line2Rest}
                        charOffset={line1.length + highlight.length + 4}
                        reduced={reduced}
                      />
                    </>
                  ) : null}
                </motion.span>
              ) : null}
            </h1>

            <motion.div style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}>
              <motion.p
                initial={reduced ? false : { opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.85 }}
                className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 md:text-xl"
              >
                {subtitle}
              </motion.p>
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.0 }}
                className="mt-10 flex flex-col gap-4 sm:flex-row"
              >
                <Button
                  asChild
                  size="lg"
                  className="bg-white font-semibold text-brand-800 shadow-[0_6px_24px_rgba(255,255,255,0.25)] hover:bg-brand-50"
                >
                  <Link href={`/${lang}/servicii`}>
                    {cta}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="border border-white/30 font-semibold text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href={`/${lang}/contact`}>{ctaSecondary}</Link>
                </Button>
              </motion.div>
            </motion.div>
          </div>

          {/* Terminal animat, cu tilt 3D la mouse */}
          <motion.div
            style={reduced ? undefined : { scale: termScale, y: termY, rotate: termRotate }}
            className="[perspective:900px]"
          >
            <motion.div
              aria-hidden="true"
              initial={reduced ? false : { opacity: 0, y: 90, scale: 0.7, rotate: -5 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
              transition={{ delay: 0.55, type: "spring", stiffness: 120, damping: 13 }}
              style={reduced ? undefined : { rotateX: termRotateX, rotateY: termRotateY }}
              className="rounded-xl border border-white/10 bg-stone-950/90 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur"
            >
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-brand-500" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
                <span className="ml-3 font-mono text-xs text-white/40">
                  rammer-tech — zsh
                </span>
              </div>
              <div className="min-h-[13.5rem] px-5 py-4 font-mono text-sm leading-7">
                {typedLines.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith("✓")
                        ? "text-emerald-400"
                        : line.startsWith("→")
                          ? "text-brand-300"
                          : "text-white/85"
                    }
                  >
                    {line}
                    {i === typedLines.length - 1 && !reduced ? (
                      <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-white/80 align-middle" />
                    ) : null}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>

        <Ticker items={tickerItems} reduced={reduced} />
      </div>
    </section>
  );
}

import Link from "next/link";
import type { PropsWithChildren } from "react";
import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { CareerPilotTrajectoryIcon } from "@/shared/components/icons/CareerPilotTrajectoryIcon";
import { ThemeModeDropdown } from "@/shared/components/theme/theme-mode-toggle";

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-background text-foreground">
      {/* Ambient Radial Halo + Grid */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,hsl(var(--primary)/0.14),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.25)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.25)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_25%,transparent_100%)]" />

      {/* Clean Sticky Top Header */}
      <header className="sticky top-0 z-40 shrink-0 border-b border-border/50 bg-background/75 backdrop-blur-xl">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
          <BrandLogo variant="navbar" className="hover:scale-105" />
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/about"
              className="hidden text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            >
              How it works
            </Link>
            <div className="hidden h-4 w-px bg-border/70 sm:block" />
            <Link
              href="/"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to Home
            </Link>
            <ThemeModeDropdown />
          </div>
        </div>
      </header>

      {/* Centered Split Auth Showcase Stage */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-10">
        <div className="mx-auto grid w-full max-w-[980px] overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xl shadow-primary/10 lg:grid-cols-[1fr_460px]">
          {/* Left Showcase Panel */}
          <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#16142c] via-[#1c193b] to-[#100f20] p-10 text-white lg:flex">
            {/* Subtle Glowing Orbs */}
            <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[#6c66e8]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-[#6c66e8]/20 blur-3xl" />

            {/* Top: Bare Spinning Icon + Stylish Headline */}
            <div className="relative space-y-6 pt-2">
              <div className="inline-flex w-fit animate-spin [animation-duration:8s]">
                <CareerPilotTrajectoryIcon className="h-14 w-14 text-[#dfddfa] drop-shadow-[0_0_16px_rgba(108,102,232,0.55)]" />
              </div>

              <div className="space-y-4">
                <h1 className="mb-0 text-balance text-3xl font-extrabold leading-[1.08] tracking-tight text-white xl:text-[2.45rem]">
                  Your career path,{" "}
                  <span className="bg-gradient-to-r from-[#dfddfa] via-[#a9a4ff] to-[#6c66e8] bg-clip-text text-transparent">
                    mapped with precision.
                  </span>
                </h1>

                <div className="h-1 w-14 rounded-full bg-gradient-to-r from-[#6c66e8] to-[#dfddfa]" />

                <p className="mb-0 max-w-sm text-[15px] leading-relaxed text-white/75">
                  Analyze your CV, match roles, and prepare for interviews in one place.
                </p>
              </div>
            </div>

            {/* Bottom: Pure Minimalist Orbital Line Art (zero extra text) */}
            <div className="pointer-events-none relative mt-10 flex items-end justify-end opacity-60">
              <svg
                viewBox="0 0 360 120"
                fill="none"
                aria-hidden="true"
                className="w-full max-w-[340px]"
              >
                <path
                  d="M8 104 C 82 96, 130 42, 206 48 C 266 53, 304 18, 352 12"
                  stroke="url(#auth-orbit-grad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M8 114 C 95 108, 155 72, 232 76 C 285 79, 320 50, 352 44"
                  stroke="url(#auth-orbit-grad)"
                  strokeWidth="1.25"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                  opacity="0.55"
                />
                <circle cx="206" cy="48" r="5" fill="#6c66e8" />
                <circle cx="206" cy="48" r="10" stroke="#dfddfa" strokeOpacity="0.35" strokeWidth="1.5" />
                <circle cx="352" cy="12" r="4" fill="#dfddfa" />
                <defs>
                  <linearGradient id="auth-orbit-grad" x1="8" y1="114" x2="352" y2="12" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#6c66e8" stopOpacity="0.1" />
                    <stop offset="0.55" stopColor="#6c66e8" stopOpacity="0.85" />
                    <stop offset="1" stopColor="#dfddfa" stopOpacity="0.95" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </section>

          {/* Right Form Container */}
          <section className="flex w-full items-center justify-center bg-card p-6 sm:p-8 lg:p-9">
            <div className="w-full max-w-[400px]">{children}</div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 shrink-0 px-4 py-3 text-center text-[11px] text-muted-foreground">
        <span>Private CV Storage · httpOnly Session Auth · Career Pilot AI</span>
      </footer>
    </div>
  );
}

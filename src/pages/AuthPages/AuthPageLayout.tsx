// src/layouts/auth/AuthLayout.tsx
import React from "react";
import { Link } from "react-router";
import GridShape from "../../components/common/GridShape";
import ThemeTogglerTwo from "../../components/common/ThemeTogglerTwo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* Soft background accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 -left-28 h-80 w-80 rounded-full bg-blue-200/55 blur-3xl dark:bg-blue-500/15" />
        <div className="absolute -bottom-32 -right-28 h-96 w-96 rounded-full bg-indigo-200/55 blur-3xl dark:bg-indigo-500/15" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        {/* LEFT: Form */}
        <div className="flex w-full items-center justify-center px-6 py-10 sm:px-10 lg:w-1/2">
          <div className="w-full max-w-md">
            {/* Mini brand on mobile */}
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <img
                src="/images/logo/Elisa.png"
                alt="Elisa Logo"
                className="h-12 w-auto"
                loading="lazy"
              />
              <div className="leading-tight">
                <div className="text-sm font-semibold">Elisa</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Elisa cùng bạn tiến xa
                </div>
              </div>
            </div>

            {/* Form card */}
            <div className="rounded-2xl border border-gray-200/70 bg-white/85 p-6 shadow-[0_22px_70px_-35px_rgba(0,0,0,0.3)] backdrop-blur dark:border-white/10 dark:bg-white/5 sm:p-8">
              {children}
            </div>

         
          </div>
        </div>

        {/* RIGHT: Brand panel */}
        <div className="relative hidden w-full overflow-hidden lg:block lg:w-1/2">
          {/* Keep current background color */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B2F6F] via-[#15357A] to-[#0E2458] dark:from-[#070B18] dark:via-[#0B1437] dark:to-[#050814]" />

          {/* Decorative grid */}
          <div className="absolute inset-0 opacity-45">
            <GridShape />
          </div>

          {/* subtle overlay */}
          <div className="absolute inset-0 bg-white/2" />

          <div className="relative z-10 flex h-full items-center justify-center p-10">
            <div className="flex max-w-xl flex-col items-center text-center">
              {/* LOGO: bigger + more pop */}
              <Link to="/" className="mb-0 inline-flex items-center justify-center">
                <img
                  src="/images/logo/Elisa.png"
                  alt="Logo"
                  className="
                    h-auto w-[520px]
                    drop-shadow-[0_34px_90px_rgba(0,0,0,0.55)]
                    [filter:drop-shadow(0_34px_90px_rgba(0,0,0,0.55))_drop-shadow(0_0_26px_rgba(255,255,255,0.18))]
                    [transform:translateZ(0)]
                  "
                  loading="lazy"
                />
              </Link>

              {/* Text box: move closer to logo */}
              <div
                className="
                  -mt-10
                  rounded-2xl border border-white/22
                  bg-white/12 px-7 py-4
                  backdrop-blur
                  shadow-[0_18px_60px_-28px_rgba(0,0,0,0.6)]
                "
              >
                <p className="text-lg font-semibold tracking-wide text-white">
                  Elisa cùng bạn tiến xa
                </p>
                <p className="mt-1 text-sm text-white/75">
                  Đăng nhập để tiếp tục trải nghiệm hệ thống.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Theme toggle */}
        <div className="fixed bottom-6 right-6 z-50">
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  );
}

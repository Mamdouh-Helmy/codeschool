"use client";

import React, { createContext, useContext } from "react";
import type { AboutContent, AboutLocale } from "./aboutContent";

type AboutData = Record<AboutLocale, AboutContent>;

const AboutContext = createContext<AboutData | null>(null);

export function AboutProvider({
  initialData,
  children,
}: {
  initialData: AboutData;
  children: React.ReactNode;
}) {
  return (
    <AboutContext.Provider value={initialData}>
      {children}
    </AboutContext.Provider>
  );
}

export function useAboutContext() {
  return useContext(AboutContext);
}

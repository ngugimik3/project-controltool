import type { Metadata, Viewport } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import "./globals.css";
import { ToastHost } from "@/components/toast";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Project Control · Davis & Shirtliff",
  description: "Track engineering projects from inception to handover.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4670FC",
};

const dashboardBoot = `try{var p=location.pathname.split("/").filter(Boolean).pop()||"";if(localStorage.getItem("pc:module-dashboard:"+p+":collapsed")==="1"){document.documentElement.setAttribute("data-dash-collapsed","1")}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${outfit.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: dashboardBoot }} />
      </head>
      <body>
        {children}
        <ToastHost />
      </body>
    </html>
  );
}

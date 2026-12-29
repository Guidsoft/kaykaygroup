import { WhatsAppEnquiry } from "./whatsapp-enquiry";
import type { Metadata } from "next";
import { Header, Footer } from "./components";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://kaykaygroup.in"),
  title: { default:"Kay Kay Group | Building Businesses. Empowering Lives.", template:"%s | Kay Kay Group" },
  description:"Discover the Kay Kay Group portfolio across education, consulting, trading, publishing, real estate, creative services, technology, astrology and social impact.",
  icons:{ icon:"/brands/kay-kay-group.png" },
  openGraph:{
    siteName:"Kay Kay Group", type:"website", locale:"en_IN",
    title:"Kay Kay Group", description:"Building Businesses. Empowering Lives.",
    images:[{url:"/brands/kay-kay-group.png",width:1254,height:1254,alt:"Kay Kay Group logo"}]
  }
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en-IN"><body><a className="skip" href="#main">Skip to content</a><Header/><main id="main">{children}</main><Footer/><WhatsAppEnquiry/></body></html>;
}

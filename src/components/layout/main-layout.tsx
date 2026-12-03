"use client"

import { ReactNode } from "react"
import { usePathname } from "next/navigation"
import Header from "./header"
import { FooterComponent } from "./footer-component"
import { SidebarProvider } from "@/components/ui/sidebar"

interface MainLayoutProps {
  children: ReactNode
}

/**
 * The frame of every page: the top navigation, the content, the footer.
 *
 * The home page is a full-bleed story, so it gets the whole width and the header
 * floats over it; every other page sits in one centred column. Nothing between a
 * page and the viewport scrolls on its own (the pinned chapters of the home story
 * rely on the window being the scroller) — wide tables scroll inside themselves.
 */
export default function MainLayout({ children }: MainLayoutProps) {
  const pathname = usePathname()
  const immersive = pathname === "/"
  // The Trading Gym is its own dark room: edge to edge, like the home page, but under a solid header
  const edgeToEdge = immersive || pathname === "/gym" || pathname.startsWith("/gym/")

  return (
    // The provider is only here for the navigation menu, which is built from sidebar parts
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full min-w-0 flex-col bg-background">
        <Header immersive={immersive} />
        {edgeToEdge ? (
          <main className="min-w-0 flex-1">{children}</main>
        ) : (
          <main className="min-w-0 flex-1">
            <div className="mx-auto w-full max-w-[1680px] px-4 pb-24 sm:px-6 lg:px-10">{children}</div>
          </main>
        )}
        <FooterComponent />
      </div>
    </SidebarProvider>
  )
}

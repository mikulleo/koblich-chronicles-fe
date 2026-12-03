"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import SidebarNav from "./sidebar-nav"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Menu, MoonIcon, SunIcon, User, LogOut, Trash2 } from "lucide-react"
import { useTheme } from "next-themes"
import { useAuth } from "@/providers/auth-provider"
import { AuthModal } from "@/components/auth/auth-modal"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { trackNavClick } from "@/lib/analytics"
import { useMembershipVisible } from "@/lib/membership/use-membership"

/** The sections in the top navigation. On small screens they move into the menu. */
const NAV_LINKS = [
  { label: "Trades", href: "/trades" },
  { label: "Charts", href: "/charts" },
  { label: "Statistics", href: "/statistics" },
  { label: "Tags", href: "/tags" },
  { label: "Tickers", href: "/tickers" },
  { label: "Trading Gym", href: "/gym" },
]

interface HeaderProps {
  /**
   * Home page: the header floats over the full-bleed story and stays transparent
   * until the page scrolls. Everywhere else it is a solid bar that sticks to the top.
   */
  immersive?: boolean
}

export default function Header({ immersive = false }: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const { user, loading, logout, deleteAccount } = useAuth()
  const { visible: membershipVisible } = useMembershipVisible()
  const pathname = usePathname()
  const [authOpen, setAuthOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  // Over a night-time chapter of the story (the Trading Gym) the header goes dark too
  const [night, setNight] = useState(false)

  useEffect(() => {
    if (!immersive) return
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      let under = false
      document.querySelectorAll(".story-night").forEach((element) => {
        const { top, bottom } = element.getBoundingClientRect()
        if (top <= 28 && bottom >= 28) under = true
      })
      setNight(under)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [immersive])

  const links = membershipVisible ? [...NAV_LINKS, { label: "Membership", href: "/membership" }] : NAV_LINKS
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      <header
        // The dark tokens are scoped to [data-theme="dark"], so this themes the header alone
        data-theme={immersive && night ? "dark" : undefined}
        className={cn(
          "top-0 z-40 h-14 w-full border-b text-foreground transition-[background-color,border-color] duration-300",
          immersive ? "fixed inset-x-0" : "sticky",
          !immersive || scrolled ? "border-border/70 bg-background/80 backdrop-blur-md" : "border-transparent bg-transparent",
        )}
      >
        <div className="mx-auto flex h-full w-full max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open the menu"
              className="-ml-2 lg:hidden"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link
              href="/"
              onClick={() => trackNavClick({ label: "Home", href: "/", source: "top_nav" })}
              className="flex items-center gap-2.5 whitespace-nowrap text-[17px] font-bold tracking-[-0.02em]"
            >
              <Image src="/logo2.png" alt="" width={28} height={28} className="rounded-lg" />
              Koblich Chronicles
            </Link>
          </div>

          <nav aria-label="Main" className="hidden items-center lg:flex">
            {links.map(({ label, href }) => {
              const active = isActive(href)
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => trackNavClick({ label, href, source: "top_nav" })}
                  className={cn(
                    "relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active ? "text-foreground" : "text-foreground/60 hover:text-foreground",
                  )}
                >
                  {/* One pill that slides to the section you are in */}
                  {active && (
                    <motion.span
                      layoutId="top-nav-active"
                      className="absolute inset-0 rounded-full bg-foreground/[0.07]"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Theme toggle button */}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {/* Both icons are rendered and CSS picks one: the theme is only known in the
                  browser, so choosing in React made the server and client markup differ. */}
              <SunIcon className="hidden h-5 w-5 [html[data-theme=dark]_&]:block" />
              <MoonIcon className="h-5 w-5 [html[data-theme=dark]_&]:hidden" />
            </Button>

            {/* Auth */}
            {!loading && (
              user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                        {(user.name || user.email)[0].toUpperCase()}
                      </div>
                      <span className="hidden sm:inline text-sm max-w-[120px] truncate">
                        {user.name || user.email}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <div className="px-2 py-1.5 text-sm">
                      <p className="font-medium truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => logout()}>
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign out
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setDeleteOpen(true)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete account
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)} className="gap-1.5">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign in</span>
                </Button>
              )
            )}
          </div>
        </div>
      </header>

      {/* Small screens: the navigation lives in a sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
            <SheetHeader className="border-b">
              <SheetTitle>Navigation</SheetTitle>
              <SheetDescription className="sr-only">All sections of Koblich Chronicles</SheetDescription>
            </SheetHeader>
            {/* Any link in the menu closes it */}
            <div className="px-2" onClick={() => setMenuOpen(false)}>
              <SidebarNav />
            </div>
          </SheetContent>
      </Sheet>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your account and all associated data (check-ins, journals, discipline logs). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={async (e) => {
                e.preventDefault()
                setDeleting(true)
                try {
                  await deleteAccount()
                  toast.success("Account deleted successfully.")
                  setDeleteOpen(false)
                } catch {
                  toast.error("Failed to delete account. Please try again.")
                } finally {
                  setDeleting(false)
                }
              }}
            >
              {deleting ? "Deleting..." : "Yes, delete my account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

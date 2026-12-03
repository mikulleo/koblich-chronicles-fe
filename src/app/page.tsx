// app/page.tsx
// A client component like the page it replaces: with a server component here, React
// derives different ids on the server and in the browser for the dialogs further down
// (a hydration warning on the Donate button).
"use client"

import { HomeStory } from "@/components/home/home-story"

export default function Home() {
  return <HomeStory />
}

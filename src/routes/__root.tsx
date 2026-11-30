import type { ReactNode } from 'react'
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import appCss from '@/styles/app.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'VivaVoice — Indian CS Lab Viva & Placement Voice Coach' },
      {
        name: 'description',
        content:
          'Voice-first viva and campus placement interview coach for Indian engineering students supporting Indian English, Hinglish, Kanglish, and Tanglish.',
      },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-slate-200/70 antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}

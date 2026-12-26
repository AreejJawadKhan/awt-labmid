# Rendering decisions

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`force-static`) | Fixed text and links with no data, so it is built once and served from the CDN. |
| `/resources` | **SSR**, dynamic (`force-dynamic`, `fetch` with `no-store`) | Results depend on `q` and `page`, and stock changes with every loan, so each request must see current data. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, `generateStaticParams`) | Item details rarely change. Cached HTML is fast; a stock count up to about a minute old is acceptable because the API enforces the real limit when a loan is made. |
| `/dashboard` | **Client Component** (TanStack Query) inside a dynamic server page | Private, per-user, interactive data with optimistic updates. The server page only checks the session. |
| `/login` | **SSG** shell + **Client Component** form | The page is the same for everyone; `signIn()` runs in the browser. |
| `/staff` | **SSR**, dynamic | Staff-only data that must be current. The role is checked on the server for each request and in the Server Action. |

The root layout reads no cookies or headers (the navigation bar gets the session on the client), so `/` and `/resources/[id]` can still be static.

Server Components are the default. `"use client"` appears only where state, effects or browser APIs are needed: the navigation bar, providers, dashboard, booking form, login form and error boundary.

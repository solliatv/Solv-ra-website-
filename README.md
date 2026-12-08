# SOLVÉRA website starter

A responsive, mobile-first static website starter. It runs without a build step or paid software.

## Preview
Open `index.html` in a modern browser.

## Publish as a static website
Upload the contents of this folder to a static hosting provider (for example, Netlify or Cloudflare Pages) with the publish directory set to the folder containing `index.html`. No build command is required.

## Included
- Responsive landing page and mobile navigation
- Genre filters and illustrative story previews
- SOLVÉRA Originals section
- Writer information section
- Dark mode

## Not live / not connected yet
This is a frontend starter only. Story cards and reading previews are illustrative. Authentication, writer applications, private manuscript storage, reader bookmarks, reading progress, founder permissions, editorial review, and publishing are not connected to Supabase. The writer-interest link is a placeholder and must be replaced with a real contact or application flow before launch.

## Before launch
1. Connect Supabase using the project's publishable key in client-side configuration only.
2. Design and test Row Level Security and founder authorization before enabling submissions or publishing.
3. Add authentication, writer applications, private manuscript uploads, and editorial workflows.
4. Test access controls, privacy, and mobile layouts.
5. Deploy to a static hosting provider and connect a domain if desired.

Never put a Supabase service-role key, database password, or other secret in browser code or a public repository.

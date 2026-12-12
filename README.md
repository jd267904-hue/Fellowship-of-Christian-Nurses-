# FCN Unimaid

A digital platform for the Fellowship of Christian Nurses, UNIMAID—combining fellowship community, academic resources, practice CBT, and an organized archive.

## Project status

**Web and mobile application foundations are in place.** The web client is prepared for Cloudflare Workers deployment; production deployment requires the Cloudflare and GitHub Actions configuration described below.

## Agreed architecture

- **Mobile:** Flutter (Android/iOS)
- **Web:** Next.js 15
- **Backend/auth/database/realtime:** Supabase
- **Media and file storage:** Cloudinary
- **Source control:** GitHub
- **Mobile builds:** Codemagic
- **Web hosting:** Cloudflare Workers using the OpenNext adapter

Both clients use the same Supabase backend and shared account system.

## Product highlights

- Nursing student registration using the agreed `NN/01/06/NNNN` format and unique registration numbers
- Admin-managed student levels: 100–500
- Level- and course-organized learning resources
- Untimed practice CBT with automatic results, corrections, and explanations
- Fellowship announcements, social posts, comments, likes, sharing, gallery, and file archive
- WhatsApp Community and post-linked discussion handoff

See:
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture Notes](docs/ARCHITECTURE.md)
- [Cloudflare Deployment Guide](docs/CLOUDFLARE_DEPLOYMENT.md)

## Security principles

- Enable Row Level Security (RLS) for exposed tables and define policies before production data is used.
- Never place Supabase service-role/secret keys in mobile or browser code.
- Treat `NEXT_PUBLIC_*` values as browser-visible.
- Use a trusted server-side flow for signed Cloudinary uploads.
- Store media metadata and references in Supabase; store uploaded files in Cloudinary.
- Keep credentials in environment configuration and never commit real secrets.

## Applications

- Web application: `apps/web` (Next.js, Cloudflare Workers)
- Mobile application: `apps/mobile` (Flutter, Codemagic)
- Shared backend: existing Supabase project
- Binary media and files: existing Cloudinary cloud

Start the web app from the repository root with `npm install` then `npm run dev`. Start the mobile app from `apps/mobile` with `flutter pub get` and provide the public Supabase URL/key using `--dart-define`. Codemagic configuration is in `codemagic.yaml`.

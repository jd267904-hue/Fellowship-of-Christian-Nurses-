# FCN Unimaid — Architecture Notes

## Status

The agreed product requirements are recorded in [Product Requirements](PRODUCT_REQUIREMENTS.md). The database foundation exists in the connected Supabase project. The web application is prepared for Cloudflare Workers using the OpenNext adapter; first production deployment requires the GitHub Actions secrets listed in [Cloudflare Deployment](CLOUDFLARE_DEPLOYMENT.md).

## System overview

```text
Flutter (Android/iOS) ─┐
                         ├── Supabase: shared Auth + Postgres + APIs/realtime
Next.js (Cloudflare) ──┘

Cloudinary: media/file storage and delivery
GitHub: source control and web deployment workflow
Codemagic: mobile builds
Cloudflare Workers: web hosting and server runtime
```

## Responsibilities

| Component | Responsibility |
| --- | --- |
| Flutter | Cross-platform mobile client |
| Next.js | Responsive web client and admin dashboard |
| Supabase | Shared identity, relational data, access control, APIs and realtime updates |
| Cloudinary | Actual image, video, audio and raw/document asset storage and delivery |
| GitHub | Versioned source, migrations, documentation and deployment automation |
| Codemagic | Automated mobile builds |
| Cloudflare Workers | Web hosting and Next.js server runtime through OpenNext |

## Product domains

- Student accounts and nursing-level records
- Admin/executive roles and permissions
- Courses and level-specific study materials
- Practice CBT questions, attempts, automatic results and answer explanations
- Fellowship announcements and social posts
- Comments, likes, sharing and post-linked WhatsApp discussions
- Gallery, events, document/file archive and member directory

## Shared backend and authorization

Both clients use the same Supabase project and shared account system. Enforce authorization in backend policies and server-side operations, not only in UI checks.

- Admins manually assign/promote a student's current level (100–500).
- Students may switch academic levels to access permitted resources; their admin-assigned level remains their official current level.
- Published courses/materials/questions should appear to eligible users promptly, using realtime or refresh mechanisms as appropriate.
- Registration-number format is `NN/01/06/NNNN`; require uniqueness. Format validation is not proof of enrollment, and the client has chosen not to use Google, email-link, or OTP verification.
- CBT is untimed practice. On submission, calculate and show results, correct answers, and explanations. Persist attempts for review.

## Media and file flow

- Cloudinary is the sole provider for binary media/file storage; do not use Supabase Storage for this project.
- Supabase stores records, ownership, permissions, Cloudinary asset/public identifiers, MIME type, file size and delivery references.
- Use a trusted Supabase Edge Function to validate authorization and generate signed Cloudinary upload parameters.
- Private/restricted files need authenticated/private delivery and backend authorization; Cloudinary folders alone are not security boundaries.
- Reconcile asset deletion with metadata and audit requirements.

## Security baseline

- Enable RLS on tables exposed through Supabase APIs and define least-privilege policies.
- Never ship service-role keys, database passwords, or privileged secrets in client code.
- Treat `NEXT_PUBLIC_*` variables as public browser configuration.
- Keep Cloudinary API secrets in Supabase Edge Function secrets.
- Validate file types, sizes and access rules; avoid exposing restricted reports publicly.
- Protect registration numbers and phone numbers as personal data; expose only what the feature requires.
- Review access policies, upload signing and secret handling before production.

## Build and deployment direction

- Web: Next.js in `apps/web`, deployed to Cloudflare Workers with `@opennextjs/cloudflare`.
- Mobile: Flutter builds automated through Codemagic.
- Source of truth: this GitHub repository.
- GitHub Actions deploys the Worker after the required repository secrets are configured and changes reach `main`.

See [Cloudflare Deployment](CLOUDFLARE_DEPLOYMENT.md) for setup and deployment instructions.

## Implementation sequence

1. Complete a replayable database migration and security/policy review.
2. Scaffold the Next.js and Flutter apps.
3. Implement auth, roles, profiles and level-aware content.
4. Implement signed Cloudinary uploads and controlled file delivery.
5. Implement academic content and CBT.
6. Implement community, announcements, gallery and WhatsApp handoff.
7. Configure CI/CD and test authorization/user journeys before launch.

# Legal documents and electronic acceptance

Simply Invent Labs LLC operates Simply Send. The public Legal Hub links the [Terms](https://simplysend.email/legal/terms), [DPA](https://simplysend.email/legal/dpa), [Privacy Policy](https://simplysend.email/legal/privacy), [Acceptable Use Policy](https://simplysend.email/legal/acceptable-use), and central [Subprocessors and Service Providers](https://simplysend.email/legal/subprocessors) page.

## One source and shared acceptance metadata

This feature is a fresh launch with no migrated or legacy acceptance records. Legal text is authored only in the landing repository's `src/content/legal/current/` HTML files. Its normal legal pages render those files. The first agreement revision is `2026-10-27` and has not been publicly released. There are no `.txt` archives, backend document copies or intermediate draft versions.

The portal and backend share a static metadata file generated from the landing source with `infrastructure/scripts/sync-legal-agreements.cjs` in the SaaS repository. It contains the agreement revision, document versions, confirmation wording and direct public links. Acceptance does not fetch the website, check publication status, or verify document/PDF hashes. Metadata syncing does not require a signed PDF. Changes that require renewed acceptance must increment the agreement revision and regenerate the shared metadata.

Historical HTML/PDF snapshots can be created explicitly at release time using `infrastructure/scripts/prepare-legal-release.cjs --publish`. This is a local archive operation, not deployment or an activation gate. Existing snapshots cannot be overwritten. Normal edits do not generate duplicate drafts.

## Account → Documents and evidence

An active root workspace owner represents authority and accepts for the customer represented by that root and its children. A transaction saves the versioned legal evidence in the Workspaces table, a compact root summary/history reference, and a `legal_document_accepted` activity event. Evidence includes the accepting representative's name/email and user ID, customer/root workspace identity, actual server-recorded time, exact statements, document titles/versions/links and company-signatory details. The evidence item uses `workspaceId = legal#<encoded-root-id>#<release>`; it is distinguished from a workspace profile by its record type. No new legal records use the Integrations table.

Signup retains its explicit acceptable-use checks, using the shared static agreement metadata. After authentication, its short-lived confirmation is submitted directly to the acceptance endpoint for the same account's own root workspace; no extra status request is required. The backend handles duplicate submissions. Missing, stale, expired or cross-account handoffs require fresh confirmation. A new social account receives its first authenticated owner confirmation. Once recorded, acceptance is shared by members/children and is not requested again for that release. The compact authenticated popup does not repeat signup checkboxes or record unseen checks as accepted.

Account → Documents provides the company-signed DPA and private acceptance receipts. Only root owners can download full receipts; other members can view shared status without the representative's private email. Receipt retrieval uses recorded evidence and does not require the current publication host to be online. No separate customer manual-signing flow is provided. The authorized company signature is `/s/ Janeev Joy`, Founder & CEO, with printed date **27 Oct 2026**; its actual application time is recorded separately. This is not a certificate-backed digital signature.

## Closure and retention

Account, workspace and administrative deletion preserve required acceptance evidence for **three years after closure**, with stable ISO closure/end dates and asynchronous DynamoDB TTL. Ordinary company profile, connection records and activity feeds are removed; a minimal deleted-workspace reference remains for the same period. Retries cannot extend retention. An incomplete cleanup/retention operation must not report successful deletion. This is a chosen business retention policy, not a universal statutory requirement. A longer documented legal hold requires separate controls.

## Legal and operational limits

The DPA describes EU SCCs under Decision (EU) 2021/914 where applicable. Required party names/addresses, applicable modules/annexes, transfer assessments, lawful provider arrangements and actual security/retention settings still need completion and verification. A signed PDF or app receipt does not complete missing SCC information. Contact **support@simplyinventlabs.com** for the company's mailing address and completion record.

The central provider page distinguishes Simply Send's providers from customer-authorized integrations such as Google Workspace, Supabase, WordPress, Zapier, Shopify, webhooks and MCP clients. Sign-in providers do not themselves authorize access to message content. Sending-region selection does not determine every support, analytics, AI or onward-delivery location. No generalized AI training or unsupported provider configuration is authorized by a listing alone.

Terms cover present and future authorized payment processors, marketplaces, resellers and procurement channels, including Stripe, AWS, Azure, Google Cloud and Shopify. Their fee calculation and seller-of-record roles remain subject to the applicable contract and mandatory protections.

A policy notice email or silence is not recorded as explicit DPA/SCC acceptance. No notice campaign or automatic acceptance is implemented. Landing-page availability does not block signup or acceptance. Verify the matching backend/shared-layer/portal changes in dev before production. No deployment is implied by this reference.

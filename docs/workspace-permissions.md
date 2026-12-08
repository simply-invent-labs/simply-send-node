# Workspace permissions

See [Mailbox Setup and Webhooks](./mailbox-setup.md) for prerequisites, the video walkthrough, and the complete setup sequence.

The user-facing guide is available at [Workspaces — Permissions](https://simplysend.email/docs/guide/workspaces#permissions).

For mailbox setup, watch [How to Set Up a Mailbox](https://youtu.be/P8SIbugLvgo). The [Mailbox Setup guide](https://simplysend.email/docs/guide/mailbox-setup#mailbox-setup-video) shows the YouTube video thumbnail with a Play button alongside inbound DNS and webhook configuration instructions. The thumbnail loads from YouTube automatically when in view; select Play to load the embedded player and watch directly on the documentation page.

Before creating a receiving mailbox, a workspace administrator must enable Mailbox on the verified domain and configure and verify its inbound MX record. Use an inbound subdomain if the root domain already receives email elsewhere; review the [Inbound MX Setup Guide](https://simplysend.email/docs/guide/domain-verification/inbound-mx) before changing existing mail routing. The documentation shows a [mailbox DNS setup screenshot](https://simplysend.email/assets/docs/mailbox-dns-setup.jpeg) above the video. Use the generated records for your own domain, not the example values. Once mailbox DNS is verified, follow the video for the remaining setup steps.

Permissions apply only to the selected workspace and an active membership. A write permission includes read access to the same resource; delete, execute, approve, send, and other actions must be granted separately. Effective access combines the role with unexpired additional grants, minus explicit denials. Non-owners cannot grant permissions they do not hold; Owner assignment and final-owner protections still apply.

Mailbox content requires inbox:read and explicit access to that mailbox; Owner or Admin status alone does not grant message access. Mailbox configuration uses mailbox:read; creation and access assignment use mailbox:write; deleting identities uses mailbox:delete. Mailbox creation exposes only eligible workspace domain choices and does not require domain:read or domain:write. Sending requires email:send and an authorized sender identity, not inbox:write. Sandbox Virtual Inbox uses email_event:read, not inbox:read. Permission grants never bypass verification, approvals, resource ownership, plan limits, or data-access policy.

These are workspace-member permissions, not a promise that every keyword has a public API endpoint. api_key permissions also satisfy the matching action on marketing_api_key, transactional_api_key, and web_api_key. Web Setup API keys have a restricted service-principal scope list and cannot inherit all user permissions. Supabase configuration additionally requires integration:write, smtp:write, and domain:read. Importing built-in templates requires factory_email_template:read and email_template:write.

## Workspace and team

| Keyword | What it allows |
| --- | --- |
| `workspace:read` | View workspace details. |
| `workspace:write` | Update workspace resources where supported. |
| `workspace:delete` | Delete the workspace; Owner-only safeguards also apply. |
| `team:read` | View members, invitations, and workspace-wide limits. |
| `team:write` | Invite or update members, resend invitations, grant additional access, manage branding, and create eligible child workspaces. |
| `team:delete` | Remove members, cancel invitations, or revoke additional grants. |
| `role:read` | View available roles. |
| `role:write` | Create or update custom roles. |
| `role:delete` | Delete custom roles. Built-in roles cannot be edited or deleted. |
| `settings:read` | View workspace settings. |
| `settings:write` | Change workspace settings, including supported security settings and the workspace name. |
| `workspace_profile:read` | View workspace company/profile details. |
| `workspace_profile:write` | Update workspace company/profile details. |
| `analytics_pii_policy:read` | View the email-event test-data access policy. |
| `analytics_pii_policy:write` | Add or update permitted test recipients and sender domains. |
| `analytics_pii_policy:delete` | Remove entries from the test-data access policy. |
| `billing:read` | View billing information for the workspace, subject to billing-account ownership checks. |
| `billing:manage` | Manage billing and eligible parent-to-child credit transfers; Owner and billing-account checks also apply. |
| `audit:read` | View the team permission audit log, including membership, role, and permission changes. |
| `support_page:read` | View operational support incidents. |
| `support_page:create` | Check paging availability and create an urgent support ticket/operational page; availability and entitlement checks still apply. |

## Domains and delivery

| Keyword | What it allows |
| --- | --- |
| `domain:read` | View domains and domain groups. |
| `domain:write` | Add or update domains and domain groups. |
| `domain:delete` | Remove domains or domain groups. |
| `domain_dns:read` | Inspect DNS, verification, DKIM, BIMI, tracking, and inbound-domain configuration. |
| `domain_dns:write` | Run domain verification or change supported DNS, tracking, and inbound-domain configuration. |
| `smtp:read` | View SMTP credential configuration. |
| `smtp:write` | Create or update SMTP credentials. |
| `smtp:delete` | Delete SMTP credentials. |
| `ip_pool:read` | View IP pools. |
| `ip_pool:write` | Create or update IP pools. |
| `ip_pool:delete` | Delete IP pools. |
| `suppression:read` | View suppressed recipients. |
| `suppression:write` | Add or update suppressions. |
| `suppression:delete` | Remove suppressions. |
| `compliance_template:read` | View compliance templates and associated approval-request resources. |
| `compliance_template:write` | Create or update compliance templates and associated approval-request resources. |
| `compliance_template:delete` | Delete compliance templates or associated approval-request resources. |

## Contacts and audiences

| Keyword | What it allows |
| --- | --- |
| `contact:read` | View contacts and custom fields. |
| `contact:write` | Create, import, or update contacts and custom fields. |
| `contact:delete` | Delete contacts or custom fields. |
| `subscription_group:read` | View subscription groups. |
| `subscription_group:write` | Create or update subscription groups. |
| `subscription_group:delete` | Delete subscription groups. |
| `segment:read` | View audience segments. |
| `segment:write` | Create or update segment definitions. |
| `segment:delete` | Delete segments. |
| `segment:execute` | Recalculate segment membership. |

## Content and automation

| Keyword | What it allows |
| --- | --- |
| `email_template:read` | View workspace email templates. |
| `email_template:write` | Create or edit workspace email templates. |
| `email_template:delete` | Delete workspace email templates. |
| `campaign:read` | View campaigns. |
| `campaign:write` | Create or edit campaign drafts. |
| `campaign:delete` | Delete campaigns. |
| `workflow:read` | View workflows. |
| `workflow:write` | Create or edit workflow definitions. |
| `workflow:delete` | Delete workflows. |
| `factory_email_template:read` | Browse the built-in template repository. Importing a template also requires email_template:write. |
| `email_template_ai:generate` | Generate AI templates or upload AI preview assets; also requires email_template:write and available quota. |
| `campaign:execute` | Schedule, start, pause, resume, stop, or otherwise execute supported campaign lifecycle actions. Approval and send-readiness checks still apply. |
| `workflow:execute` | Activate, pause, resume, or otherwise execute supported workflow lifecycle actions. Approval and readiness checks still apply. |
| `campaign:approve` | Approve campaign content; does not itself grant drafting or execution. |
| `email_template:approve` | Approve template content; does not itself grant editing or sending. |
| `workflow:approve` | Approve workflow content; does not itself grant editing or execution. |

## Credentials and integrations

| Keyword | What it allows |
| --- | --- |
| `api_key:read` | View supported API-key resources across key types. |
| `api_key:write` | Create or update supported API keys across key types. |
| `api_key:delete` | Delete supported API keys across key types. |
| `marketing_api_key:read` | View Marketing API keys. |
| `marketing_api_key:write` | Create or update Marketing API keys. |
| `marketing_api_key:delete` | Delete Marketing API keys. |
| `transactional_api_key:read` | View Transactional API keys. |
| `transactional_api_key:write` | Create or update Transactional API keys. |
| `transactional_api_key:delete` | Delete Transactional API keys. |
| `web_api_key:read` | View Web Setup API keys. |
| `web_api_key:write` | Create or update Web Setup API keys and their allowed scopes. |
| `web_api_key:delete` | Delete Web Setup API keys. |
| `webhook:read` | View webhook configuration. |
| `webhook:write` | Create or update webhook configuration. |
| `webhook:delete` | Delete webhooks. |
| `integration:read` | View integration configuration and connection status. |
| `integration:write` | Configure or update integrations. |
| `integration:delete` | Remove integration connections. |
| `webhook:execute` | Run supported webhook test or retry actions. |
| `integration:execute` | Run supported integration sync or execution actions. |

## Mailbox and reporting

| Keyword | What it allows |
| --- | --- |
| `inbox:read` | View received messages, sent items, threads, search results, and drafts for authorized mailboxes. |
| `inbox:write` | Change message state, including read/unread and moving messages to trash. Requires explicit mailbox access; does not manage mailbox identities. |
| `inbox:delete` | Delete mailbox messages or sent items; this does not authorize deleting mailbox configuration. |
| `analytics:read` | View aggregate statistics and workspace activity. |
| `analytics:write` | Defined analytics mutation capability; the current central route map does not assign an analytics-write action. |
| `email_event:read` | View email events, live events, and the Sandbox Virtual Inbox, subject to data redaction. |
| `email_event:write` | Add or update email-event annotations. |
| `email:send` | Send email and use authorized sender identities. Does not grant received-mail access. Draft mutations also require inbox:read; verification, mailbox assignment, balance, and plan limits still apply. |
| `email_event_recipient:read` | Reveal recipient identity on readable email events, subject to workspace data-access policy. Does not grant event-list access by itself. |
| `email_event_subject:read` | Reveal subjects on readable email events. Does not grant event-list access by itself. |
| `email_event_diagnostics:read` | Reveal delivery diagnostics on readable email events. Does not grant event-list access by itself. |
| `mailbox:read` | View mailbox and send-only identity configuration under Account → Mailboxes. Does not grant message access. |
| `mailbox:write` | Create receiving mailboxes or send-only identities and assign/revoke member access. Includes mailbox:read and a restricted eligible-domain picker; does not grant domain-page access. |
| `mailbox:delete` | Delete mailbox or send-only identity configuration. Separate from deleting messages; mailbox:read is needed to use the Account management screen. |

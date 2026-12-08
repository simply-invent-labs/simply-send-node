# WordPress plugin

The official **Simply Invent Labs — Simply Send** plugin routes WordPress `wp_mail` through the transactional HTTP API. This covers password resets, site notifications, and contact forms that use WordPress mail; plugins using their own delivery service require separate configuration. No Node SDK installation is required inside WordPress.

The WordPress.org submission is under review. The requested permalink is `simply-invent-labs-simply-send`. Directory installation will be available after approval and publication. Regional setup below applies to version 1.0.7 and later.

## Requirements

- WordPress 5.8+ with permission to install plugins.
- PHP 7.4+ with OpenSSL AES-256-GCM.
- A Simply Send account, verified transactional domain, transactional API key, and Account ID.
- Required compliance templates configured in Simply Send.
- API key, Account ID, verified transactional domain, and compliance templates must belong to the selected workspace region.
- Outbound HTTPS access to that region’s transactional sending endpoint (listed below).

## Setup

Later steps stay disabled until the current step’s required fields are complete. Use Continue to collapse the completed step and open the next one. Completed headings retain green checks and can be expanded to review or edit earlier choices.

1. After directory approval and publication, open WordPress → Plugins → Add New and search for **Simply Invent Labs — Simply Send**, published by Simply Invent Labs. Install and activate it. The requested permalink is `simply-invent-labs-simply-send`.
2. Open Settings → Simply Send. In step 1, choose the region card for your existing workspace: United States, Australia, Canada, or Europe. Cards show a flag and location. Selection updates dashboard links and the API endpoint; it does not move or create a workspace.
3. In step 2, use **Create an API key** to open that region’s dashboard and create a transactional key. Use **Find your Account ID** to open its Account page. Enter both values. SMTP credentials cannot authenticate this plugin. **Show/Hide** reveals only a key being entered, not the saved key.
4. In step 3, enter **From email** on a domain verified for transactional sending in that region. **From name** is optional; otherwise the site name is used. Keep **Use this sender for site emails** selected to override sender names and addresses provided by other plugins.
5. Disable competing SMTP/email-routing plugins. In step 4, select **Send site email through Simply Send** and click **Complete setup**. Leave the key blank on later saves in the same region to retain the stored key.
6. Under **Send your first test email**, enter an inbox you control and click **Send test email**. Confirm receipt, check spam, and inspect email activity in the selected region. An accepted API response alone does not confirm inbox delivery. Test a password reset and contact form as well.

For testing or manual installation, optionally upload an official Simply Send ZIP through Plugins → Add New → Upload Plugin. Normal directory installation does not require downloading a ZIP yourself.

## Workspace regions

| Region | API Keys | Account | Transactional sending endpoint |
| --- | --- | --- | --- |
| United States (East) | [API Keys](https://app.simplysend.email/api-keys) | [Account](https://app.simplysend.email/account) | `https://tapi.simplysend.email/send` |
| Australia (Sydney) | [API Keys](https://au-app.simplysend.email/api-keys) | [Account](https://au-app.simplysend.email/account) | `https://au-tapi.simplysend.email/send` |
| Canada (Central) | [API Keys](https://ca-app.simplysend.email/api-keys) | [Account](https://ca-app.simplysend.email/account) | `https://ca-tapi.simplysend.email/send` |
| Europe (Frankfurt) | [API Keys](https://eu-app.simplysend.email/api-keys) | [Account](https://eu-app.simplysend.email/account) | `https://eu-tapi.simplysend.email/send` |

Endpoints are fixed per region. Custom URLs and automatic cross-region fallback are not supported. The selected endpoint appears under **Connection details**.

Changing regions clears the credential and From email fields. Enter the selected region’s API key, Account ID, and verified sender, then save again. Test sending is disabled until the page reloads after saving. Site emails continue using the saved setup until you save the change. Only one regional setup is saved at a time.

## Delivery limits and templates

- Use either To/CC or BCC; mixed messages fail before sending.
- Attachments require one To recipient and no CC/BCC, with at most 10 readable local files. Account message-size and sending limits still apply. Unsupported combinations do not silently drop recipients or files.
- Emails with attachments estimated at 1.5 MiB or larger (including Base64 expansion and message overhead) automatically use regional `POST /attachments`, signed HTTPS file uploads, and `POST /send` with `attachmentSubmissionId`. Smaller attachments remain inline. Authorization and send share an idempotency key.
- The service enforces your workspace’s approved final-email limit, up to 40 MB including MIME overhead. Larger email sizes require approval under Account → Approvals. PHP memory and execution limits may impose lower limits.
- Reply-To and HTML/plain-text messages are supported.
- The plugin adds each missing `{{company_address_html}}`, `{{unsubscribe_email_html}}`, and `{{report_abuse_email_html}}` marker to the HTML body. Simply Send replaces markers with configured templates during sending. Configure required templates before sending.

## Troubleshooting

Verify the selected region matches your workspace and that the key is transactional, active, and associated with its Account ID. Check that the sender domain is verified in the same region and check and account sending permissions. Configure any required compliance templates. For network failures, ensure outbound HTTPS to the selected region’s API is allowed; TLS is verified and redirects are disabled. Large attachments also require outbound HTTPS PUT access to the signed regional Amazon S3 upload hosts.

OpenSSL AES-256-GCM is required to store the key. Re-enter it after changing WordPress authentication salts or upgrading from an older storage format. An enabled plugin with unusable credentials fails instead of silently falling back to PHP mail.

For messages bypassing the plugin, check competing mail handlers and form plugins with separate delivery services. Contact support with error details and WordPress/PHP versions; never share API keys or passwords.

## Billing and privacy

The plugin is free to install. Sending counts against your Simply Send account plan and allowance, with billing managed in Simply Send. Installation does not create an account or subscription. See [pricing](https://www.simplysend.email/pricing).

After configuration and enablement, message bodies, sender and recipient details, supported headers, and attachments are sent over HTTPS to the selected region’s transactional API. Large attachments are uploaded to regional Amazon S3 storage through short-lived signed URLs. File metadata and SHA-256 checksums authorize the uploads. The key and Account ID authenticate Simply Send API requests and are never sent to file upload URLs. Activation alone does not contact the service; the plugin collects no separate telemetry. See [terms](https://www.simplysend.email/terms) and [privacy](https://www.simplysend.email/privacy).

Full guide: https://www.simplysend.email/docs/guide/integrations/wordpress-plugin

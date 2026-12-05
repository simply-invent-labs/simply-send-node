<p align="center">
  <a href="https://simplysend.email">
    <img src="https://simplysend.email/sse-logo-bw-256x.png" alt="Simply Send" width="100" height="100" />
  </a>
</p>

<h1 align="center">SimplySend Node.js SDK</h1>

<p align="center">
  Official Node.js SDK for SimplySend - a premium, high-performance transactional and marketing email sending and management platform.
</p>
<p align="center">
  <a href="https://www.npmjs.com/package/simplysend"><img src="https://img.shields.io/npm/v/simplysend.svg" alt="npm version" /></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-blue.svg" alt="Node Version" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-Ready-blue.svg" alt="TypeScript" /></a>
</p>

## Features

- **Strict Separation of Concerns**: Exposes three dedicated client classes for Transactional API, Marketing API, and Web Setup API.
- **Lightweight & Dependency-free**: Uses native `fetch` (requires Node.js 22+). No heavy dependencies.
- **Dual module support**: Pre-built ESM (ES Modules) and CJS (CommonJS) formats.
- **Strongly Typed**: Full TypeScript support with detailed interfaces.
- **Smart Attachments**: Pass raw Node.js `Buffer` objects; the SDK sends small messages inline and handles the upload steps for larger transactional emails automatically.

## Installation

```bash
npm install simplysend
```

---

## What's New in v6

v6 aligns the Web Setup SDK with the current WAPI contract and adds typed helpers for domain features.

- Create domains with `POST`.
- Partially update domain groups, contacts, subscription groups, templates, compliance templates, and webhooks with `PATCH`.
- Configure and verify click tracking and inbound email with `client.domains` helpers.

### Migrating from v5

This is a breaking WAPI change. Upgrade the SDK and deploy the corresponding Web Setup API changes together:

```bash
npm install simplysend@^6.0.0
```

If you call WAPI directly rather than through this SDK, update the following request methods:

| Operation | v5 and earlier | v6 |
| --- | --- | --- |
| Create domain | `PUT /web-setup/domains` | `POST /web-setup/domains` |
| Update a domain group | `PUT` | `PATCH` |
| Update a contact | `PUT` | `PATCH` |
| Update a subscription group or subscription | `PUT` | `PATCH` |
| Update a template, compliance template, or webhook | `PUT` | `PATCH` |

The existing SDK method names are unchanged. Update the package version; the SDK sends the correct v6 method automatically.

```typescript
await client.domains.configureClickTracking(domainId, true);
await client.domains.verifyClickTracking(domainId);

await client.domains.configureInboundEmail(domainId, {
  enabled: true,
  inboxSubdomain: 'inbound',
});
await client.domains.verifyInboundEmail(domainId);
```

---

## Client Initialization

To connect to SimplySend, you will initialize the specialized client class corresponding to the API features you need. Each constructor requires your **Account ID** and the respective **API Key** (retrieved from the **Settings** page in your SimplySend Dashboard).

### 1. SimplySendTransactionalClient

Used to send transactional emails (OTPs, receipts, alerts).

```typescript
import { SimplySendTransactionalClient } from 'simplysend';

const client = new SimplySendTransactionalClient({
  accountId: 'ss_acc_123456',
  apiKey: 'ss_api_key_abcdef'
});
```

### 2. SimplySendMarketingClient

Used to send newsletters or marketing campaigns.

```typescript
import { SimplySendMarketingClient } from 'simplysend';

const client = new SimplySendMarketingClient({
  accountId: 'ss_acc_123456',
  apiKey: 'ss_api_key_abcdef'
});
```

### 3. SimplySendWebSetupClient

Used for resource management (domains, templates, subscribers, webhooks).

```typescript
import { SimplySendWebSetupClient } from 'simplysend';

const client = new SimplySendWebSetupClient({
  accountId: 'ss_acc_123456',
  apiKey: 'ss_api_key_abcdef'
});
```

---

## Usage Examples

## SMTP character encoding

The SMTP relay's [Character Encoding and Charset guide](https://simplysend.email/docs/guide/smtp#character-encoding) explains how to send multilingual subjects, display names, bodies, and attachment filenames. The Node SDK uses the JSON API; the SMTP credential fallback is a setting for SMTP submissions, not an SDK request field.

Prefer UTF-8 with a MIME-aware SMTP library. A Subject encoded-word such as `=?UTF-8?B?...?=` declares that header's charset; each text body part declares its own charset with `Content-Type: text/html; charset=UTF-8` or `text/plain`. A body declaration does not apply to the subject. Base64 and quoted-printable are transfer encodings, not charset declarations.

For legacy SMTP clients, set **Fallback text encoding (charset)** when creating or editing the application's credential in [SMTP Credentials](https://app.simplysend.email/smtp). The selector is disabled when that credential does not support the setting. The default is **No fallback**, which preserves existing MIME parsing behavior without automatically detecting a legacy encoding.

With a fallback selected:

- Declared MIME charsets take precedence. Valid UTF-8 headers are preserved; supported unlabelled human-readable headers whose bytes are not valid UTF-8 use the selected fallback.
- Plain-text and HTML body parts without a charset use the fallback directly. Explicitly declare UTF-8 on UTF-8 body parts, even when the subject requires a legacy fallback.
- Supported display names and unlabelled filename metadata can use the fallback. Email addresses are not charset-guessed, and attachment contents are not transcoded.
- Supported fallbacks are Windows-1252 / CP1252, GB18030, Big5, Shift JIS, EUC-KR, Windows-1251, ISO-8859-2, Windows-1256, Windows-1255, and Windows-874. Select the application's actual encoding, not a language-based guess. Different legacy encodings need explicit MIME declarations or separate credentials.

For example, with Windows-1252 selected, an unlabelled CP1252 subject uses that fallback while a body declaring `charset=UTF-8` still uses UTF-8. Settings can take up to 65 minutes to reach new SMTP connections; reconnect before retesting. A fallback cannot correct an explicitly wrong charset or recover characters already replaced with literal question marks at the source. See [SMTP encoding troubleshooting](https://simplysend.email/docs/guide/smtp#encoding-troubleshooting) for the complete recovery steps and MIME examples.

### 1. Send a Transactional Email

```typescript
import { SimplySendTransactionalClient, SendTransactionalEmailResponse } from 'simplysend';

const client = new SimplySendTransactionalClient({
  accountId: 'ss_acc_123',
  apiKey: 'ss_api_key_abc'
});

try {
  const response: SendTransactionalEmailResponse = await client.email.send({
    from: 'Acme Welcome Team <welcome@yourverifieddomain.com>', // Verified domain email with display name
    to: 'customer@example.com',                     // Valid email or "Display Name <email@example.com>"
    cc: 'manager@example.com',                      // Optional: CC recipient(s)
    bcc: 'admin@example.com',                       // Optional: BCC recipient(s)
    // Note: BCC is mutually exclusive with TO and CC. Use either TO/CC or BCC, not both.
    subject: 'Welcome!',                            // UTF-8 text, max 998 chars per line
    html: "<h1>Hello, World!</h1><p>Thank you for signing up.</p><br><br><p>{{unsubscribe_email_html}}</p><p>{{company_address_html}}</p>", // Include required compliance markers; standard total email limit: 2 MiB
    text: 'Hello, World! Thank you for signing up.', // Optional: Plain text version for accessibility
    replyTo: 'support@yourverifieddomain.com',      // Optional: "Display Name <email@example.com>" or "email@example.com>"
    enableClickTracking: true,                      // Optional: Boolean for link tracking
    enableOpenTracking: true,                       // Optional: Boolean for open tracking
    attachments: [
      {
        name: 'invoice.pdf',                        // File name with extension
        contentType: 'application/pdf',             // MIME type (PDF, PNG, JPG, CSV, DOCX)
        content: Buffer.from('PDF content here...'), // Automatically encoded to base64 by SDK
      }
    ]
  });

  console.log('Transactional email sent. Message ID:', response.data?.messageId);
} catch (error) {
  console.error('Failed to send email:', error.message);
}
```

#### Large transactional attachments (up to 40 MB final email)

Use `client.email.send({ ... })` as usual. The SDK handles the extra upload steps automatically when an email exceeds 2 MiB; no interface change is required. If you call the REST API directly, see the [Upload Attachments API reference and complete send example](https://simplysend.email/docs/api/transactional/attachments).

The standard limit is 2 MiB per email. To send a larger transactional email, open [Account → Approvals](https://app.simplysend.email/account#approvals), select **Transactional Email Size Increase**, and describe the total email size and expected sending volume you need. Wait until the request is approved and your workspace limit is updated before sending.

An approved limit can be up to **40 MB (40,000,000 bytes) for the final email**, including the body, headers, MIME overhead, and Base64-encoded attachments. The body and other non-attachment data must stay within 2 MiB, and you can attach up to 10 files per email. The attached files alone cannot total 40 MB. If your workspace is not approved or the email exceeds its approved size, the API returns an error.

### 2. Send a Marketing Email

For marketing sends, the HTML body, plain-text body, and subject share a combined limit of **512 KiB (524,288 bytes)**. Leave room for personalization, compliance content, and tracking added during processing. Attachments are not supported; do not include an `attachments` field in a marketing send request.

```typescript
import { SimplySendMarketingClient, SendMarketingEmailResponse } from 'simplysend';

const client = new SimplySendMarketingClient({
  accountId: 'ss_acc_123',
  apiKey: 'ss_api_key_xyz'
});

try {
  const response: SendMarketingEmailResponse = await client.email.send({
    from: 'newsletter@yourverifieddomain.com',
    to: 'subscriber@example.com',
    // Note: BCC and CC are not supported for marketing emails. Use the "to" field only.
    subject: 'June Newsletter',
    html: '<h1>Our monthly updates</h1><p>Here is what is new...</p>{{company_address_html}}{{unsubscribe_email_html}}',
    subscriptionGroupId: 'sub_group_123', // Required
    campaignId: 'camp_abc_456',           // Optional campaign tracking
    enableClickTracking: true,
    enableOpenTracking: true,
  });

  console.log('Marketing email sent. Message ID:', response.data?.messageId);
} catch (error) {
  console.error('Failed to send marketing email:', error.message);
}
```

### 3. Manage Web Setup Resources (Domains, Contacts, Subscription Groups, Subscribers)

```typescript
import { SimplySendWebSetupClient } from 'simplysend';

const client = new SimplySendWebSetupClient({
  accountId: 'ss_acc_123',
  apiKey: 'ss_api_key_789'
});

// 1. Add a domain to verify
const { data: { useCases } } = await client.domains.getUseCases();
const transactional = useCases.find(item => item.useCase === 'tx' && item.canSendEmail);
if (!transactional) throw new Error('Transactional domain setup is unavailable in this region');

const newDomain = await client.domains.create({
  domain: 'mycompany.com',
  useCaseId: transactional.id
});
console.log('Verification records:', newDomain.dnsRecords);
// Publish those records, then verify the domain. If the apex already has an SPF
// TXT from Google Workspace, Microsoft 365, or another provider, merge Simply Send
// into that record — do not add a second v=spf1 TXT.
// https://simplysend.email/docs/guide/domain-verification/spf
// https://simplysend.email/blog/setup-spf-record

// Optional domain features are configured through the Web Setup API:
// PATCH /web-setup/domains/{domainId}/features/click-tracking
// PATCH /web-setup/domains/{domainId}/features/inbound-email
// POST  /web-setup/domains/{domainId}/features/{feature}/verify
// Each operation has its own API reference page. See:
// https://simplysend.email/docs/api/domains/click-tracking/configure
// https://simplysend.email/docs/api/domains/click-tracking/verify
// https://simplysend.email/docs/api/domains/inbound-email/configure
// https://simplysend.email/docs/api/domains/inbound-email/verify

// Update a domain group:
// PATCH /web-setup/domain-groups/{groupId}
// https://simplysend.email/docs/api/domain-groups/update

// 2. Create a Contact profile globally in the Contacts Directory
// Note: Contacts must exist globally before they can be subscribed to groups.
const contactResponse = await client.contacts.createContact({
  email: 'alice.smith@example.com',
  firstName: 'Alice',
  lastName: 'Smith',
  phone: '+1234567890',
  globalStatus: 'active',
  consentMethod: 'single_opt_in',
  consentDetails: 'User checked physical agreement box during customer onboarding'
});
console.log('Contact created:', contactResponse.data.contact);

// 3. Create a Subscription Group (audience list)
const groupResponse = await client.contacts.createSubscriberGroup({
  name: 'Newsletter List',
  description: 'Monthly updates newsletter list'
});
const subscriptionGroupId = groupResponse.data.group.subscriptionGroupId!;
console.log('Group created:', groupResponse.data.group);

// 4. Subscribe the contact to the group list
const subscriptionResponse = await client.contacts.addSubscriber(subscriptionGroupId, {
  email: 'new-user@example.com',
  isActive: true,
  consentMethod: 'single_opt_in',
  consentDetails: 'Footer newsletter subscription form'
});
console.log('Subscribed to group:', subscriptionResponse.data.subscriber);

// 5. Register a Webhook to subscribe to inbound email received events
const newWebhook = await client.webhooks.create({
  url: 'https://your-server.com/webhooks/simply-send',
  events: ['email_received'],
  description: 'Webhook to receive inbound support emails'
});
console.log('Webhook created successfully with ID:', newWebhook.webhookId);
```

---

## Client Configurations

When initializing, each client class expects exactly the same configuration properties:

| Property | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `accountId` | `string` | **Yes** | Your unique SimplySend Account ID, found on the Account page of the [SimplySend website](https://app.simplysend.email/account). |
| `apiKey` | `string` | **Yes** | The SimplySend API Key for authentication, found on the API Keys page of the [SimplySend website](https://app.simplysend.email/api-keys). |

---

## Error Handling

The SDK exposes descriptive error classes to help you debug integration issues:

```typescript
import { SimplySendTransactionalClient, SimplySendHttpError, SimplySendValidationError } from 'simplysend';

try {
  // 1. Instantiation validation (throws locally)
  const client = new SimplySendTransactionalClient({
    accountId: '', // Throws validation error locally
    apiKey: 'ss_api_key_...'
  });

  // 2. Request parameter validation (throws locally)
  await client.email.send({
    from: 'sender@domain.com',
    to: '', // Throws validation error locally
    subject: 'Hello',
    html: '...'
  });
} catch (error) {
  if (error instanceof SimplySendValidationError) {
    // Local validation failed (field check did not hit the network)
    console.error('Validation failed on field:', error.field); // e.g. "accountId", "to"
    console.error('Message:', error.message);
  } else if (error instanceof SimplySendHttpError) {
    // API server responded with a non-2xx status code
    console.error('HTTP Status:', error.statusCode); // e.g. 403, 400
    console.error('Error Code:', error.reasonCode); // e.g. "SENDING_PAUSED"
    console.error('Message:', error.message);
  } else {
    // Generic connection/network failure
    console.error('Network/Request Error:', error.message);
  }
}
```

## BCC Usage

The SDK supports BCC (Blind Carbon Copy) for transactional emails. BCC recipients are hidden from other recipients.

### BCC-only Send

To send a BCC-only email (no visible TO or CC recipients), provide only the `bcc` field:

```typescript
const response = await client.email.send({
  from: 'sender@yourdomain.com',
  bcc: 'recipient@example.com',
  subject: 'Subject',
  html: '<p>Email content</p>'
});
```

### BCC with TO/CC

The SDK enforces that BCC is mutually exclusive with TO and CC. You cannot use BCC together with TO or CC - the SDK will throw a validation error:

```typescript
// This will throw a SimplySendValidationError
await client.email.send({
  from: 'sender@yourdomain.com',
  to: 'to@example.com',
  bcc: 'bcc@example.com',  // ❌ Error: BCC cannot be used with TO
  subject: 'Subject',
  html: '<p>Email content</p>'
});
```

### Multiple BCC Recipients

You can pass an array of BCC recipients:

```typescript
const response = await client.email.send({
  from: 'sender@yourdomain.com',
  bcc: ['bcc1@example.com', 'bcc2@example.com'],
  subject: 'Subject',
  html: '<p>Email content</p>'
});
```

## Marketing Email Limitations

Marketing emails have different requirements than transactional emails for compliance reasons:

### No BCC or CC Support

Marketing emails do not support BCC or CC recipients. This is because:

- BCC addresses cannot be tracked for unsubscribes
- Consent verification requires visible recipient information
- RFC 8058 compliance requires clear unsubscribe mechanisms

Always use the `to` field for marketing emails:

```typescript
// ✅ Correct - Marketing email with TO only
await marketingClient.email.send({
  from: 'newsletter@yourdomain.com',
  to: 'subscriber@example.com',
  subject: 'Newsletter',
  html: '<p>Content</p>',
  subscriptionGroupId: 'group_123'
});

// ❌ Error - BCC not supported for marketing emails
await marketingClient.email.send({
  from: 'newsletter@yourdomain.com',
  bcc: 'bcc@example.com',  // Will throw validation error
  subject: 'Newsletter',
  html: '<p>Content</p>',
  subscriptionGroupId: 'group_123'
});
```

## Domain authentication

Before sending, publish the DNS records returned by `domains.create` and verify the domain in the dashboard. A domain may have only one SPF TXT record. If Google Workspace, Microsoft 365, or another provider already published SPF, merge Simply Send into that record — do not add a second `v=spf1` line.

Domain API responses use provider-neutral verification fields and omit internal provider identifiers and routing metadata. DNS record names and values remain exact because they are required to configure your domain; use the values returned for your domain rather than copying sample targets.

- [SPF setup guide](https://simplysend.email/docs/guide/domain-verification/spf)
- [How to set up your SPF record correctly](https://simplysend.email/blog/setup-spf-record)
- [Domain verification](https://simplysend.email/docs/guide/domain-verification)

## License

MIT

## Email source tags

Transactional and marketing `email.send` requests accept an optional `tag`, such as `tag: "billingWorker01"`. Use 1–128 ASCII letters or numbers to identify an app, service, device, or credential installation in email event details. Do not include personal, confidential, or sensitive information. SMTP clients can use the `X-Simply-Send-Tag` header.

Recipient engagement IP addresses remain internal and are omitted from customer email-event responses and webhook payloads.

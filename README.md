<p align="center">
  <a href="https://simplysend.dev">
    <img src="https://simplysend.dev/sse-logo-bw-256x.png" alt="Simply Send" width="100" height="100" />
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

## Legal Policies

Use of the SimplySend API and SDK is subject to the [Terms of Service](https://simplysend.dev/terms), [Privacy Policy](https://simplysend.dev/privacy), [Acceptable Use Policy](https://simplysend.dev/acceptable-use), and [Cookie Policy](https://simplysend.dev/cookie-policy).

For AWS Marketplace purchase, account linking, and billing setup, see the [AWS Marketplace integration guide](https://simplysend.dev/docs/guide/aws). For email event definitions, see the [Email Events guide](https://simplysend.dev/docs/guide/email-events) or the [SDK event reference](docs/email-events.md).

For HTTP error status codes, API error codes, and recommended remedies, see [API errors and remedies](docs/api-errors.md) or the canonical [online API Error Codes reference](https://simplysend.dev/docs/api/errors).

Recipient engagement IP addresses are kept internal and are omitted from customer email-event responses and webhook payloads.

## Installation

```bash
npm install simplysend
```

---

## What's New in v8.1

The default U.S. Transactional, Marketing, and Web Setup API endpoints now use the `simplysend.dev` domain. Update any firewall, proxy, or hostname allowlists before upgrading. An explicit `baseUrl` continues to take precedence.

```bash
npm install simplysend@^8.1.0
```

---

## What's New in v8

v8 updates contacts, subscription memberships, and list pagination to match the current Web Setup API. It adds exact email and phone contact lookup, individual contact detail operations, contact subscription listing, and deletion jobs for all contacts or all subscriptions in a group.

### Breaking changes and migrating from v7

Install v8 with:

```bash
npm install simplysend@^8.0.0
```

- Contact creation accepts `emails`, `phones`, and `addresses` arrays. Contact responses contain `contactId` and a `details` array. Use `lookupContacts({ type, value })` to find contacts by a complete email address or phone number, then use `contactId` for contact operations.
- `deleteContact` is replaced by `deleteContacts`, which takes an array of contact IDs. `updateContact` updates contact fields. Use the contact detail methods to add, update, or remove email addresses, phone numbers, and addresses.
- `addSubscriber` requires a contact ID, either its email or `detailKey`, and nested consent. `getSubscriber` and `deleteSubscriber` take a `{ type: 'email', value: email }` selector. `updateSubscriber` takes that selector and `isActive: false`. Subscription results are available under `data.subscription`, with consent under `consent`.
- Contact and subscriber list queries no longer accept `search`. Contact list queries no longer accept `status`; use exact contact lookup when searching by email or phone. Subscriber lists accept `contactId` and `isActive` filters.
- Domain, domain group, and webhook list methods return paginated response objects instead of arrays. Pass `limit` and `cursor` in the query and use `data.nextCursor` to fetch the next page. `domainGroups.getByOwner` follows the same pattern.

Deploy the corresponding API changes and migrate existing membership data before switching clients to v8. See [Contacts and subscription memberships](docs/contacts-and-subscriptions.md) for request and response details.

---

## What's New in v7

v7 updates the SDK to match the current Simply Send API contracts. Compared with v6, it adds:

- Regional endpoints for U.S., Australia, Canada, and Europe accounts through the optional `region` setting. U.S. remains the default.
- Optional `tag` values on transactional and marketing sends for correlating email events with an app, service, or device.
- Automatic direct-to-storage uploads for large transactional attachments. The SDK keeps inline sending for small messages; approved workspaces can send final emails up to 40 MB.
- More complete recipient and retry response types, including pending states, retry status, recipient `emailId` values when available, and sandbox simulation details.
- Security hardening rejects redirects, validates Web Setup resource IDs and HTTPS attachment upload URLs, and updates vulnerable build tooling.

### Breaking changes and migrating from v6

Install v7 with:

```bash
npm install simplysend@^7.0.0
```

The Web Setup use-case object has a new shape. Update code that reads the old fields:

| v6 field       | v7 field       |
| -------------- | -------------- |
| `useCaseId`    | `id`           |
| `name`         | `useCaseName`  |
| —              | `useCase`      |
| —              | `canSendEmail` |

The v7 object also retains `description`. For example, check `useCase === 'tx'` and `canSendEmail` when selecting a transactional use case.

Transactional recipient combinations are now passed to the API for workspace policy validation. The SDK no longer rejects `bcc` combined with `to` or `cc` locally; those combinations still require the workspace configuration to allow them.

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

| Operation                                          | v5 and earlier           | v6                        |
| -------------------------------------------------- | ------------------------ | ------------------------- |
| Create domain                                      | `PUT /web-setup/domains` | `POST /web-setup/domains` |
| Update a domain group                              | `PUT`                    | `PATCH`                   |
| Update a contact                                   | `PUT`                    | `PATCH`                   |
| Update a subscription group or subscription        | `PUT`                    | `PATCH`                   |
| Update a template, compliance template, or webhook | `PUT`                    | `PATCH`                   |

The existing SDK method names are unchanged. Update the package version; the SDK sends the correct v6 method automatically.

```typescript
await client.domains.configureClickTracking(domainId, true);
await client.domains.verifyClickTracking(domainId);

await client.domains.configureInboundEmail(domainId, {
  enabled: true,
  inboxSubdomain: "inbound",
});
await client.domains.verifyInboundEmail(domainId);
```

---

## Client Initialization

All three clients support an optional `region`: `us` (United States East), `au` (Australia Sydney), `ca` (Canada Central), or `eu` (Europe Frankfurt). Use credentials created in that region. Omitting it selects the U.S. `.dev` endpoints; an explicit `baseUrl` takes precedence.

```typescript
const client = new SimplySendTransactionalClient({
  accountId: process.env.SIMPLYSEND_ACCOUNT_ID!,
  apiKey: process.env.SIMPLYSEND_API_KEY!,
  region: 'au',
});
```

Each region requires a separate account and setup. Some domain DNS records may be reusable, but most need to be added or updated. Contact support before migrating. See [regions, API endpoints, data handling, and migration](docs/regions.md), including `baseUrl` instructions for SDK releases that predate the region option.

To connect to SimplySend, you will initialize the specialized client class corresponding to the API features you need. Each constructor requires your **Account ID** and the respective **API Key** (retrieved from the **Settings** page in your SimplySend Dashboard).

### 1. SimplySendTransactionalClient

Used to send transactional emails (OTPs, receipts, alerts).

```typescript
import { SimplySendTransactionalClient } from "simplysend";

const client = new SimplySendTransactionalClient({
  accountId: "ss_acc_123456",
  apiKey: "ss_api_key_abcdef",
});
```

### 2. SimplySendMarketingClient

Used to send newsletters or marketing campaigns.

```typescript
import { SimplySendMarketingClient } from "simplysend";

const client = new SimplySendMarketingClient({
  accountId: "ss_acc_123456",
  apiKey: "ss_api_key_abcdef",
});
```

### 3. SimplySendWebSetupClient

Used for resource management (domains, templates, subscribers, webhooks).

```typescript
import { SimplySendWebSetupClient } from "simplysend";

const client = new SimplySendWebSetupClient({
  accountId: "ss_acc_123456",
  apiKey: "ss_api_key_abcdef",
});
```

---

## Usage Examples

## SMTP character encoding

The SMTP relay's [Character Encoding and Charset guide](https://simplysend.dev/docs/guide/smtp#character-encoding) explains how to send multilingual subjects, display names, bodies, and attachment filenames. The Node SDK uses the JSON API; the SMTP credential fallback is a setting for SMTP submissions, not an SDK request field.

Prefer UTF-8 with a MIME-aware SMTP library. A Subject encoded-word such as `=?UTF-8?B?...?=` declares that header's charset; each text body part declares its own charset with `Content-Type: text/html; charset=UTF-8` or `text/plain`. A body declaration does not apply to the subject. Base64 and quoted-printable are transfer encodings, not charset declarations.

For legacy SMTP clients, set **Fallback text encoding (charset)** when creating or editing the application's credential in [SMTP Credentials](https://app.simplysend.dev/smtp). The selector is disabled when that credential does not support the setting. The default is **No fallback**, which preserves existing MIME parsing behavior without automatically detecting a legacy encoding.

With a fallback selected:

- Declared MIME charsets take precedence. Valid UTF-8 headers are preserved; supported unlabelled human-readable headers whose bytes are not valid UTF-8 use the selected fallback.
- Plain-text and HTML body parts without a charset use the fallback directly. Explicitly declare UTF-8 on UTF-8 body parts, even when the subject requires a legacy fallback.
- Supported display names and unlabelled filename metadata can use the fallback. Email addresses are not charset-guessed, and attachment contents are not transcoded.
- Supported fallbacks are Windows-1252 / CP1252, GB18030, Big5, Shift JIS, EUC-KR, Windows-1251, ISO-8859-2, Windows-1256, Windows-1255, and Windows-874. Select the application's actual encoding, not a language-based guess. Different legacy encodings need explicit MIME declarations or separate credentials.

For example, with Windows-1252 selected, an unlabelled CP1252 subject uses that fallback while a body declaring `charset=UTF-8` still uses UTF-8. Settings can take up to 65 minutes to reach new SMTP connections; reconnect before retesting. A fallback cannot correct an explicitly wrong charset or recover characters already replaced with literal question marks at the source. See [SMTP encoding troubleshooting](https://simplysend.dev/docs/guide/smtp#encoding-troubleshooting) for the complete recovery steps and MIME examples.

## Sandbox Testing

Use a Sandbox workspace to test your integration without sending external email or affecting live sender reputation. Sandbox uses the same `SimplySendTransactionalClient`, `SimplySendMarketingClient`, endpoints, and SMTP relay as a Live workspace; initialize the SDK with credentials created in the sandbox workspace. The Transactional API endpoint is `https://tapi.simplysend.dev/send` and the Marketing API endpoint is `https://mapi.simplysend.dev/send`; there is no separate sandbox endpoint.

Set up a Sandbox in nine small steps:

1. In Account, open Workspaces.
2. Click New Workspace.
3. Fill in the new workspace form:
   - Workspace Type: Sandbox
   - Parent Workspace: an active, paid Live workspace
   - Workspace Name: a name for your test workspace
   - Workspace Email: the contact email for this workspace
4. Click Create Workspace.
5. Stay in the Live parent workspace. Open Account → Email Credits, choose the Sandbox, and transfer credits to it. This gives the Sandbox workspace credits to send test emails.
6. Go back to the Workspaces view. Click the Sandbox workspace you created.
7. After switching to the Sandbox workspace, add a strict test subdomain under a verified domain in the direct Live parent, such as `test.example.com` under `example.com`. It is verified right away. Do not add DNS records.
8. Create Unsubscribe and Company Address compliance templates with valid HTML. They are approved right away.
9. Create sandbox API or SMTP credentials. Keep them separate from Live credentials.

The predefined addresses below trigger specific simulated outcomes. Any other valid recipient that passes send validation produces a simulated delivery event. This applies to both API and SMTP sends.

| Recipient                      | Simulated lifecycle                        |
| ------------------------------ | ------------------------------------------ |
| `deliver@simplysend.email`     | Send, then Delivery                        |
| `hard-bounce@simplysend.email` | Send, then permanent Bounce                |
| `soft-bounce@simplysend.email` | Send, then transient Bounce                |
| `complain@simplysend.email`    | Send, then Delivery, then Complaint        |
| `delay@simplysend.email`       | Send, then Delivery delay, then Delivery   |
| `open@simplysend.email`        | Send, then Delivery, then Open             |
| `click@simplysend.email`       | Send, then Delivery, then Open, then Click |

```typescript
import { SimplySendTransactionalClient } from "simplysend";

const sandboxClient = new SimplySendTransactionalClient({
  accountId: "your_sandbox_workspace_id",
  apiKey: "your_sandbox_transactional_api_key",
});

const response = await sandboxClient.email.send({
  from: "Acme Test <hello@test.example.com>",
  to: "hard-bounce@simplysend.email",
  subject: "Sandbox permanent bounce test",
  html: "<p>This email produces a simulated permanent bounce.</p>{{unsubscribe_email_html}}{{company_address_html}}",
  text: "This email produces a simulated permanent bounce.",
});

console.log(response.data);
```

A sandbox request is acknowledged and marked as simulated after validation passes and its simulation is recorded and submitted for event processing. Transactional responses retain `from`, `totalRecipients`, and recipient details; Marketing responses also retain their `jobId`. Email records and lifecycle events are processed asynchronously. To inspect simulated message content and event sequences, open **Virtual Inbox** in the sandbox workspace at [app.simplysend.dev/virtual-inbox](https://app.simplysend.dev/virtual-inbox). It is a read-only view of synthetic sandbox messages, not a configurable mailbox. Active webhooks receive the normal lifecycle event with `data.object.simulated: true` and `data.object.environment: "sandbox"`; route those test events away from production automation. Sandbox supports up to 10 API or SMTP sends per workspace per minute. Email content, previews, event history, and related analytics expire after five days and are removed asynchronously.

Sandbox sends consume the Sandbox workspace's own email balance at the applicable Transactional or Marketing rate. A billing owner can transfer credits from the parent workspace before testing. For workspace setup, parent-child rules, members, roles, branding, Live email-event test-data access, billing, Virtual Inbox, and a detailed FAQ, see the [Workspaces guide](https://simplysend.dev/docs/guide/workspaces). For API and SMTP examples, webhook assertions, a full test plan, and simulated-delivery limitations, see the [Sandbox Testing guide](https://simplysend.dev/docs/guide/sandbox-testing).

---

### 1. Send a Transactional Email

```typescript
import {
  SimplySendTransactionalClient,
  SendTransactionalEmailResponse,
} from "simplysend";

const client = new SimplySendTransactionalClient({
  accountId: "ss_acc_123",
  apiKey: "ss_api_key_abc",
});

try {
  const response: SendTransactionalEmailResponse = await client.email.send({
    from: "Acme Welcome Team <welcome@yourverifieddomain.com>", // Verified domain email with display name
    to: "customer@example.com", // Valid email or "Display Name <email@example.com>"
    cc: "manager@example.com", // Optional: CC recipient(s)
    bcc: "admin@example.com", // Optional: BCC recipient(s)
    // Note: BCC is mutually exclusive with TO and CC. Use either TO/CC or BCC, not both.
    subject: "Welcome!", // UTF-8 text, max 998 chars per line
    html: "<h1>Hello, World!</h1><p>Thank you for signing up.</p><br><br><p>{{unsubscribe_email_html}}</p><p>{{company_address_html}}</p>", // Include required compliance markers; standard total email limit: 2 MiB
    tag: "billingWorker01", // Optional app/service/device identifier; shown on each event. Never include personal or sensitive information.
    text: "Hello, World! Thank you for signing up.", // Optional: Plain text version for accessibility
    replyTo: "support@yourverifieddomain.com", // Optional: "Display Name <email@example.com>" or "email@example.com>"
    enableClickTracking: true, // Optional: Boolean for link tracking
    enableOpenTracking: true, // Optional: Boolean for open tracking
    attachments: [
      {
        name: "invoice.pdf", // File name with extension
        contentType: "application/pdf", // MIME type (PDF, PNG, JPG, CSV, DOCX)
        content: Buffer.from("PDF content here..."), // Automatically encoded to base64 by SDK
      },
    ],
  });

  for (const recipient of response.data?.recipients ?? []) {
    console.log(recipient.email, recipient.emailId, recipient.messageId);
  }
} catch (error) {
  console.error("Failed to send email:", error.message);
}
```

Transactional send responses include an `emailId` for sent and pending recipients. A failed entry in a partial response may lack an ID. Use an email ID to find the record in Email Events, and do not resubmit an accepted request. The recipient's provider `messageId` may become available when the provider accepts the email. See [email send retries](docs/email-send-retries.md).

A successful response can have `status: "partial"` when recipient outcomes differ. Check each recipient's `status`: `sent`, `suppressed`, or `failed`. Suppressed recipients do not have a provider message ID. When every recipient is suppressed, the API returns an error whether Simply Send or the provider reported the suppression.

`totalRecipients` retains its existing processed-recipient count and may differ from the recipient list length for mixed outcomes. Some incomplete sends return an error instead of a successful partial response; server errors may omit recipient details.

For example, a successful send with one suppressed recipient can return:

```json
{
  "success": true,
  "data": {
    "message": "Email processed with mixed recipient outcomes",
    "from": "sender@yourdomain.com",
    "totalRecipients": 1,
    "status": "partial",
    "recipients": [
      { "email": "recipient@example.com", "role": "to", "status": "sent", "emailId": "email_123_abc", "messageId": "provider-message-id" },
      { "email": "blocked@example.com", "role": "cc", "status": "suppressed", "emailId": "email_1234567890_def456" }
    ]
  }
}
```

When an eligible error is accepted for automatic retry, the response is pending:

```json
{
  "success": true,
  "data": {
    "message": "Email accepted for retry processing",
    "from": "sender@yourdomain.com",
    "totalRecipients": 1,
    "status": "pending",
    "retryStatus": "retry_scheduled",
    "recipients": [{ "email": "recipient@example.com", "role": "to", "status": "pending", "emailId": "email_123_abc" }]
  }
}
```

Manual review uses `retryStatus: "awaiting_review"`. If all recipients are suppressed, the API responds with HTTP 400 and an error such as:

```json
{
  "success": false,
  "error": {
    "code": "ALL_RECIPIENTS_SUPPRESSED",
    "message": "All recipients are suppressed. Email attempt failed - recipients are suppressed (invalid, bounced, complaint, etc). Remove from your senders list or contact support to re-enable. This is counted in email usage.",
    "details": {
      "suppressedRecipients": [{ "email": "blocked@example.com", "reason": "Unknown reason", "bounceType": null, "diagnosticCode": null }],
      "messageId": null,
      "countedTowardsQuota": true
    }
  }
}
```

The SDK throws `SimplySendHttpError` for unsuccessful HTTP responses; inspect the error for the API response.

#### Large transactional attachments (up to 40 MB final email)

Use `client.email.send({ ... })` as usual. The SDK handles the extra upload steps automatically when an email exceeds 2 MiB; no interface change is required. If you call the REST API directly, see the [Upload Attachments API reference and complete send example](https://simplysend.dev/docs/api/transactional/attachments).

The standard limit is 2 MiB per email. To send a larger transactional email, open [Account → Approvals](https://app.simplysend.dev/account#approvals), select **Transactional Email Size Increase**, and describe the total email size and expected sending volume you need. Wait until the request is approved and your workspace limit is updated before sending.

An approved limit can be up to **40 MB (40,000,000 bytes) for the final email**, including the body, headers, MIME overhead, and Base64-encoded attachments. The body and other non-attachment data must stay within 2 MiB, and you can attach up to 10 files per email. The attached files alone cannot total 40 MB. If your workspace is not approved or the email exceeds its approved size, the API returns an error.

### 2. Send a Marketing Email

For marketing sends, the HTML body, plain-text body, and subject share a combined limit of **512 KiB (524,288 bytes)**. Leave room for personalization, compliance content, and tracking added during processing. Attachments are not supported; do not include an `attachments` field in a marketing send request.

```typescript
import {
  SimplySendMarketingClient,
  SendMarketingEmailResponse,
} from "simplysend";

const client = new SimplySendMarketingClient({
  accountId: "ss_acc_123",
  apiKey: "ss_api_key_xyz",
});

try {
  const response: SendMarketingEmailResponse = await client.email.send({
    from: "newsletter@yourverifieddomain.com",
    to: "subscriber@example.com",
    // Note: BCC and CC are not supported for marketing emails. Use the "to" field only.
    subject: "June Newsletter",
    html: "<h1>Our monthly updates</h1><p>Here is what is new...</p><br><br><p>{{unsubscribe_email_html}}</p><p>{{company_address_html}}</p>",
    subscriptionGroupId: "sub_group_123", // Required
    campaignId: "camp_abc_456", // Optional campaign tracking
    tag: "billingWorker01", // Optional app/service/device identifier; shown on each event. Never include personal or sensitive information.
    enableClickTracking: true,
    enableOpenTracking: true,
  });

  console.log("Status:", response.data?.status);
  if (response.data?.jobId) console.log("Queued job ID:", response.data.jobId);
  for (const recipient of response.data?.recipients ?? []) console.log(recipient.email, recipient.emailId);
} catch (error) {
  console.error("Failed to send marketing email:", error.message);
}
```

Successful marketing responses include `data.jobId`. Email Events records created for the same tracked request share that job ID, including suppressed or failed records. Tracked errors include it in `error.details.jobId`. Errors before tracking may lack a job ID. When some recipients are queued and others are suppressed, the response is `partial` with a status for each recipient. Ordinary queued recipients may omit `emailId`. When a request is accepted for retry or review, it keeps the job ID and includes an `emailId` for each pending recipient. Do not resubmit an accepted request.

Example marketing response with mixed recipient outcomes:

```json
{
  "success": true,
  "data": {
    "message": "Marketing email queued for processing",
    "jobId": "job_1234567890_abc",
    "status": "partial",
    "from": "marketing@yourdomain.com",
    "totalRecipients": 1,
    "recipients": [
      { "email": "subscriber@example.com", "role": "to", "status": "queued" },
      { "email": "blocked@example.com", "role": "to", "status": "suppressed", "emailId": "email_1234567890_def456" }
    ]
  }
}
```

### 3. Manage Web Setup Resources (Domains, Contacts, Subscription Groups, Subscribers)

```typescript
import { SimplySendWebSetupClient } from "simplysend";

const client = new SimplySendWebSetupClient({
  accountId: "ss_acc_123",
  apiKey: "ss_api_key_789",
});

// 1. Add a domain to verify
const { data: { useCases } } = await client.domains.getUseCases();
const transactional = useCases.find(item => item.useCase === 'tx' && item.canSendEmail);
if (!transactional) throw new Error('Transactional domain setup is unavailable in this region');

const newDomain = await client.domains.create({
  domain: "mycompany.com",
  useCaseId: transactional.id,
});
console.log("Verification records:", newDomain.dnsRecords);
// Publish those records, then verify the domain. If the apex already has an SPF
// TXT from Google Workspace, Microsoft 365, or another provider, merge Simply Send
// into that record — do not add a second v=spf1 TXT.
// https://simplysend.dev/docs/guide/domain-verification/spf
// https://simplysend.dev/blog/setup-spf-record

// Optional domain features are configured through the Web Setup API:
// PATCH /web-setup/domains/{domainId}/features/click-tracking
// PATCH /web-setup/domains/{domainId}/features/inbound-email
// POST  /web-setup/domains/{domainId}/features/{feature}/verify
// Each operation has its own API reference page. See:
// https://simplysend.dev/docs/api/domains/click-tracking/configure
// https://simplysend.dev/docs/api/domains/click-tracking/verify
// https://simplysend.dev/docs/api/domains/inbound-email/configure
// https://simplysend.dev/docs/api/domains/inbound-email/verify

// Update a domain group:
// PATCH /web-setup/domain-groups/{groupId}
// https://simplysend.dev/docs/api/domain-groups/update

// 2. Create a contact in the workspace directory.
const contactResponse = await client.contacts.createContact({
  emails: ["alice.smith@example.com"],
  firstName: "Alice",
  lastName: "Smith",
  phones: ["+12025550123"],
});
const { contact } = contactResponse.data;

// 3. Create a subscription group.
const groupResponse = await client.contacts.createSubscriberGroup({
  name: "Newsletter List",
  description: "Monthly updates newsletter list",
});
const subscriptionGroupId = groupResponse.data.group.subscriptionGroupId!;

// 4. Subscribe the contact's email with its consent evidence.
const subscriptionResponse = await client.contacts.addSubscriber(subscriptionGroupId, {
  contactId: contact.contactId,
  email: "alice.smith@example.com",
  consent: { method: "single_opt_in", details: "Footer newsletter signup" },
});
console.log("Subscription:", subscriptionResponse.data.subscription);

// 5. Register a Webhook to subscribe to inbound email received events
const newWebhook = await client.webhooks.create({
  url: "https://your-server.com/webhooks/simply-send",
  events: ["email_received"],
  description: "Webhook to receive inbound support emails",
});
console.log("Webhook created successfully with ID:", newWebhook.webhookId);
```

---

## Client Configurations

When initializing, each client class expects exactly the same configuration properties:

| Property    | Type     | Required | Description                                                                                                                               |
| :---------- | :------- | :------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| `accountId` | `string` | **Yes**  | Your unique SimplySend Account ID, found on the Account page of the [SimplySend website](https://app.simplysend.dev/account).           |
| `apiKey`    | `string` | **Yes**  | The SimplySend API Key for authentication, found on the API Keys page of the [SimplySend website](https://app.simplysend.dev/api-keys). |

---

## Error Handling

The SDK exposes descriptive error classes to help you debug integration issues:

```typescript
import {
  SimplySendTransactionalClient,
  SimplySendHttpError,
  SimplySendValidationError,
} from "simplysend";

try {
  // 1. Instantiation validation (throws locally)
  const client = new SimplySendTransactionalClient({
    accountId: "", // Throws validation error locally
    apiKey: "ss_api_key_...",
  });

  // 2. Request parameter validation (throws locally)
  await client.email.send({
    from: "sender@domain.com",
    to: "", // Throws validation error locally
    subject: "Hello",
    html: "...",
  });
} catch (error) {
  if (error instanceof SimplySendValidationError) {
    // Local validation failed (field check did not hit the network)
    console.error("Validation failed on field:", error.field); // e.g. "accountId", "to"
    console.error("Message:", error.message);
  } else if (error instanceof SimplySendHttpError) {
    // API server responded with a non-2xx status code
    console.error("HTTP Status:", error.statusCode); // e.g. 403, 400
    console.error("Error Code:", error.reasonCode); // e.g. "SENDING_PAUSED"
    console.error("Message:", error.message);
  } else {
    // Generic connection/network failure
    console.error("Network/Request Error:", error.message);
  }
}
```

## BCC Usage

The SDK supports BCC (Blind Carbon Copy) for transactional emails. BCC recipients are hidden from other recipients.

### BCC-only Send

To send a BCC-only email (no visible TO or CC recipients), provide only the `bcc` field:

```typescript
const response = await client.email.send({
  from: "sender@yourdomain.com",
  bcc: "recipient@example.com",
  subject: "Subject",
  html: "<p>Email content</p>",
});
```

### BCC with TO/CC

The SDK enforces that BCC is mutually exclusive with TO and CC. You cannot use BCC together with TO or CC - the SDK will throw a validation error:

```typescript
// This will throw a SimplySendValidationError
await client.email.send({
  from: "sender@yourdomain.com",
  to: "to@example.com",
  bcc: "bcc@example.com", // ❌ Error: BCC cannot be used with TO
  subject: "Subject",
  html: "<p>Email content</p>",
});
```

### Multiple BCC Recipients

You can pass an array of BCC recipients:

```typescript
const response = await client.email.send({
  from: "sender@yourdomain.com",
  bcc: ["bcc1@example.com", "bcc2@example.com"],
  subject: "Subject",
  html: "<p>Email content</p>",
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
  from: "newsletter@yourdomain.com",
  to: "subscriber@example.com",
  subject: "Newsletter",
  html: "<p>Content</p>",
  subscriptionGroupId: "group_123",
});

// ❌ Error - BCC not supported for marketing emails
await marketingClient.email.send({
  from: "newsletter@yourdomain.com",
  bcc: "bcc@example.com", // Will throw validation error
  subject: "Newsletter",
  html: "<p>Content</p>",
  subscriptionGroupId: "group_123",
});
```

## Domain authentication

Before sending, publish the DNS records returned by `domains.create` and verify the domain in the dashboard. A domain may have only one SPF TXT record. If Google Workspace, Microsoft 365, or another provider already published SPF, merge Simply Send into that record — do not add a second `v=spf1` line.

Domain API responses include the DNS records needed to configure your domain. Documentation examples illustrate common record formats; after creating a domain, use the actual DNS records returned for that domain because targets can vary by region.

- [SPF setup guide](https://simplysend.dev/docs/guide/domain-verification/spf)
- [How to set up your SPF record correctly](https://simplysend.dev/blog/setup-spf-record)
- [Domain verification](https://simplysend.dev/docs/guide/domain-verification)

## License

MIT

## Email source tags

Transactional and marketing `email.send` requests accept an optional `tag`, such as `tag: "billingWorker01"`. Use 1–128 ASCII letters or numbers to identify an app, service, device, or credential installation in email event details. Do not include personal, confidential, or sensitive information. SMTP clients can use the `X-Simply-Send-Tag` header.

Recipient engagement IP addresses remain internal and are omitted from customer email-event responses and webhook payloads.

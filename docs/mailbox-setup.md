# Mailbox Setup and Webhooks

The [Mailbox Setup and Webhooks guide](https://simplysend.email/docs/guide/mailbox-setup) includes a mailbox DNS screenshot, an embedded video with a visible thumbnail, and detailed written steps. The guide is now available at `/docs/guide/mailbox-setup`; the old `/docs/guide/inbound-emails` URL permanently redirects to it.

## Prerequisites

- Select the Live workspace that owns the domain and mailbox. Sandbox Virtual Inbox cannot receive external mail.
- The manager needs `mailbox:write` to create identities and grant access. DNS setup requires the relevant domain permissions and access to the DNS provider.
- Reading messages requires `inbox:read` and explicit mailbox assignment. Message-state changes require `inbox:write`, message deletion requires `inbox:delete`, and sending requires `email:send`.
- Webhooks are optional for reading messages in Simply Send. For application event delivery, prepare an HTTPS endpoint; the person configuring the webhook needs `webhook:write`.

### For yourself

If you are already an active member of the selected workspace, no self-invitation or new member is needed. Continue to steps 1–2 and select yourself when granting access. The relevant permissions and an explicit mailbox assignment are still required, including for Owners and Admins.

### For another user

If the other user is not already an active member, someone with `team:write` invites them under Account → Workspaces → Members → Add Member. Wait for acceptance before assigning the mailbox in step 2. Skip the invitation for an existing active member and check their reading and sending permissions.

## Which roles have mailbox permissions?

Owner and Admin include `mailbox:read`, `mailbox:write`, and `mailbox:delete` by default, allowing them to view, create, assign, and delete mailbox identities. They also include `inbox:read`, `inbox:write`, `inbox:delete`, and `email:send`.

Other built-in roles do not include these mailbox or inbox permissions, or `email:send`, by default. Use a custom role or additional grants for narrower access, such as `inbox:read` plus mailbox assignment for reading without management.

Owners and Admins still need explicit mailbox assignment to read its messages or send from its identity. Configuration management does not automatically grant message access.

## Step-by-step setup

Complete steps 1–2 to receive and read mail in Simply Send. Step 3 is optional and only needed when your own application should receive email events through a webhook.

| Step | Where | What to do |
| --- | --- | --- |
| For another user only | [Account → Workspaces → Members](https://app.simplysend.email/account#workspaces) | Invite only if the other user is not already active, then wait for acceptance. Skip the invitation for yourself or an existing active member. Check their reading and sending permissions. |
| [1. Set up DNS](https://simplysend.email/docs/guide/mailbox-setup#step1-dns) | [Domains](https://app.simplysend.email/domains) and your DNS provider | Verify the domain, enable Mailbox, then publish and verify inbound MX. |
| [2. Create an identity and grant access](https://simplysend.email/docs/guide/mailbox-setup#mailbox-setup-video) | [Account → Mailboxes](https://app.simplysend.email/account#mailboxes) | Provision a receiving identity, then grant access to an active workspace member. The step 2 video and written walkthrough cover both actions. |
| [3. Create a webhook (optional)](https://simplysend.email/docs/guide/mailbox-setup#step2-webhook) | [Webhooks → Add Webhook](https://app.simplysend.email/webhooks) | Only for receiving email events in your own application: subscribe your HTTPS endpoint to Email Received (`email_received`). Not required for receiving or reading mail in Simply Send. |

## Step 1: Mailbox DNS setup

Open the verified domain under Domains, enable Mailbox, then configure and verify its inbound MX record. Prefer an inbound subdomain when the root domain already receives mail elsewhere. Review the [Inbound MX Setup Guide](https://simplysend.email/docs/guide/domain-verification/inbound-mx) before changing existing mail routing.

The [DNS screenshot](https://simplysend.email/assets/docs/mailbox-dns-setup.jpeg) is an example only. Use records generated for your own domain.

## Step 2: Mailbox identity and user access — video walkthrough

Once DNS is verified, [watch the video](https://youtu.be/P8SIbugLvgo) for the remaining steps, or use the written instructions below. The landing-page guide shows a thumbnail automatically and loads the embedded player only when Play is selected.

### Step 1: Set up DNS records

1. Open Domains, select your domain, and complete normal sending-domain verification.
2. Enable Mailbox in the domain configuration. Choose an inbound subdomain prefix if needed and save it.
3. Add the generated inbound MX host, destination, and priority at your DNS provider; use your own domain's generated values.
4. Wait for DNS propagation and verify the inbound configuration in Simply Send before provisioning a receiving mailbox.

### Step 2 written walkthrough: Create and assign a mailbox identity

Open Account → Mailboxes and select Provision identity. Choose a receive-capable mailbox, not a send-only identity. Choose Private for one user or Shared for multiple users within workspace limits. Select an eligible domain, enter the email prefix and required sender name, review the receive and send-as addresses, and provision the identity.

The eligible-domain picker does not require access to the full Domains page.

Select Grant Access on the identity and choose yourself or another active workspace member. Invite the other user first only if they are not already active, and wait for acceptance. Confirm the assignment and check their `inbox:read` and, if needed, `email:send` grants.

The user selects this workspace and opens Mailbox in the left navigation. Send a test message to the receive address and check that it arrives. Owners and Admins also need explicit mailbox assignment to read messages.

### Step 3 (Optional): Create a webhook for your application

Open Webhooks → Add Webhook, enter your HTTPS endpoint, and select Email Received (`email_received`). Create the webhook and securely store the signing secret. Keep it server-side; verify incoming signatures against the raw request body.

Send another test email and verify receipt in both the mailbox and your endpoint. This guide concerns workspace UI setup; it does not introduce mailbox-management methods in the Node SDK.

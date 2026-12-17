# Webhook delivery and unsubscribe events

## Verify signatures

Each request includes `X-Webhook-Signature`, the hex-encoded HMAC-SHA256 of the exact HTTP request body using the webhook signing secret. A secret is generated automatically when you create a webhook. On the Webhooks page, use the eye button next to that webhook’s signing secret to reveal and copy it; this requires Webhook Secret: Read permission. Keep the secret on your server. Verify the raw body bytes with a constant-time comparison before parsing or processing. For multipart requests, include the entire body, boundaries and attachments. Custom headers can also be configured.

## Delivery and retries

Return a 2xx response after durably accepting an event. Other responses, timeouts and delivery errors are failures. Standard events have a five-second timeout; inbound email requests have a 15-second timeout. Failed messages are retried with a three-minute queue visibility timeout and up to three receives in total; timing can vary. Messages exceeding the receive limit move to a dead-letter queue. More than five consecutive failed delivery attempts disable the webhook; a successful delivery resets the failure count. Monitor failures and disabled webhooks, and reconcile records after an outage.

Delivery is at least once. Retries of the same queued event preserve the payload `id`, which is also sent in `X-Webhook-Event-Id`. Verify signatures and process events idempotently by payload ID. Separate events can have different IDs even when they relate to the same email.

## Unsubscribe events

The `email_unsubscribed` event may include `data.object.resubscribeUrl`. Present or share this optional URL with the recipient so they can request a confirmation email on the page it opens. Alternatively, when the recipient asks to resubscribe in your application, your server can POST to the URL to request the email directly.

The POST does not reactivate the subscription. The recipient must open the confirmation link in the email and click Confirm subscription on the page it opens. A successful request returns HTTP 202; a recent request can also return 202 without sending another email. The confirmation link in the email expires after one hour. Handle missing or unavailable URLs and do not treat a 202 as proof of delivery or renewed consent.

Treat the URL as private. Only share it with the recipient named in the event, and handle events where it is absent. See the [webhook payload reference](https://simplysend.dev/docs/api/webhooks#payload-email-unsubscribed) for an example.

## Received email events

`email_received` always includes basic event details: message and domain identifiers, domain, sender, recipient, subject, attachment presence and timestamp. The default `event_details` mode excludes the email body and attachment files. When configuring the webhook, select any combination of:

- **Full email body:** `data.object.text` and `data.object.html`, up to 2 MiB combined.
- **Attachment files:** A multipart POST with event JSON in `event` and file parts named `attachment_0`, `attachment_1`, etc. Attachment metadata contains the matching `fieldName`.
- **Attachment download links:** Each attachment's metadata includes a temporary `downloadUrl` and `expiresIn` in seconds. Links expire within one hour and may expire sooner.

Files and links can be selected together. When either is selected, `data.object.attachments` includes metadata such as filename, content type, size and disposition. Without files, the POST is JSON. Verify the signature over the complete raw body in either format. Forwarding content requires Inbox Read permission and access to the mailbox. When content is requested, `contentStatus` is `available`, `access_revoked`, or `expired_or_deleted`; unavailable content is omitted. Access is checked at delivery and download time. Treat download links as private.

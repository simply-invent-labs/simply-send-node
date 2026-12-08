# Deliverability WAPI reference

This mirrors the [landing-page API reference](https://simplysend.email/docs/api/deliverability). These endpoints require a control-plane deployment containing the deliverability integration. A documentation update does not verify that a deployment is live.

Use a WAPI key in the X-Api-Key header. The key determines the workspace. X-Id is optional; if provided, it must match that workspace's account. Do not use a transactional or marketing send key.

The examples below use native fetch, not newly introduced SDK methods.

## Endpoints and existing permissions

| Method and path | Required WAPI key permissions |
| --- | --- |
| GET /web-setup/deliverability/summary | analytics:read |
| GET /web-setup/deliverability/recipients | email_event:read and email_event_recipient:read |
| POST /web-setup/deliverability/recipients/investigate | email_event:read, email_event_recipient:read and suppression:read |

The base URL is https://wapi.simplysend.email. No domain or DNS permission grants deliverability access. There is no separate deliverability:read permission. Existing keys are not automatically granted these permissions.

Optional email_event_diagnostics:read exposes diagnosticCode, bounceSubType, complaintFeedbackType, suppressionReason and errorMessage where present. Without it, those fields are omitted. Email subjects and bodies are not returned.

## Request parameters

| Parameter | Meaning |
| --- | --- |
| emailType | transactional (default) or marketing; not an account/workspace selector |
| startTimestamp | Inclusive UTC ISO 8601 string, e.g. 2026-10-19T00:00:00.000Z |
| endTimestamp | Exclusive UTC ISO 8601 string; defaults to now and cannot be in the future |
| eventTypes | Summary only: comma-separated distinct event types |
| eventType | Affected recipients only: bounce (default), complaint, unsubscribe or other |
| recipientEmail | Required investigation body field; never put it in a URL |
| limit | Detail endpoints only: integer from 1 to 50; default 25 |
| cursor | Detail endpoints only: exact nextCursor from the previous response |

Windows cannot exceed 90 days. Summary and affected recipients default to 24 hours before the end; investigation defaults to 30 days before the end. Date-only strings and Unix timestamps are rejected.

Summary eventTypes supports send, delivery, bounce, complaint, unsubscribe, open, click and other. The default excludes open and click.

GET endpoints take query parameters. Investigation takes all parameters in the JSON body and rejects URL query parameters. Earlier draft names accountType, from, to, statuses, status and email are not aliases. Portal and MCP contracts remain unchanged.

## Native Node.js examples

    const summaryUrl = new URL("https://wapi.simplysend.email/web-setup/deliverability/summary");
    summaryUrl.search = new URLSearchParams({
      emailType: "transactional",
      startTimestamp: "2026-10-19T00:00:00.000Z",
      endTimestamp: "2026-10-20T00:00:00.000Z",
      eventTypes: "send,delivery,bounce,complaint,unsubscribe"
    }).toString();
    const response = await fetch(summaryUrl, {
      headers: { "X-Api-Key": "your_wapi_key" }
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error?.message || "Request failed");
    }
    console.log(result.data.counts);

For affected recipients, use /web-setup/deliverability/recipients with emailType, eventType and optional timestamps, limit and cursor as query parameters.

    const response = await fetch("https://wapi.simplysend.email/web-setup/deliverability/recipients/investigate", {
      method: "POST",
      headers: {
        "X-Api-Key": "your_wapi_key",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        recipientEmail: "recipient@example.com",
        emailType: "transactional",
        limit: 25
      })
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error?.message || "Request failed");
    }
    console.log(result.data);

## Responses and pagination

Success always uses an object with success: true and data. Errors use success: false and error containing code and message, with a non-2xx HTTP status.

All success responses include emailType, startTimestamp, endTimestamp, endExclusive: true and generatedAt.

- Summary returns counts keyed by event type and complete: true after reading every matching query page.
- Affected recipients returns eventType, recipients and nextCursor. Rows are events, not deduplicated recipients.
- Investigation returns recipientEmail, totals, totalsComplete: true, totalsNote, currentSuppression, messages and nextCursor. totals.totalMessages counts message records in the window, not provider-confirmed sends. Other totals summarize their latest stored outcomes, not every historical event.
- currentSuppression contains hasActiveSuppressions, entries (scope and optional domain/groupId), checkedAt and a note. It includes current workspace/domain/group suppressions and platform hard-bounce information without other tenants' private details. It does not authorize sending.
- Optional message fields are omitted when not available; they are not guaranteed null fields. Messages follow the recipient index and are not guaranteed to be chronological.

Pass nextCursor as cursor until it is null, including after an empty page. Keep emailType, eventType or recipientEmail unchanged. Omit timestamps on continuation to retain the frozen window, or repeat the original timestamps exactly. Cursors cannot be reused for another workspace, recipient, email type, event type or time window.

## Errors and operational limits

- HTTP 400: invalid parameters or malformed JSON; handler validation uses INVALID_ARGUMENT.
- HTTP 403: missing/invalid key or insufficient permissions; Gateway errors and handler errors can have different codes but share the same envelope.
- HTTP 503: data could not be read completely within the 20-second/500-data-request budget or a dependency failed. WAPI exposes INTERNAL_ERROR with a sanitized message, not backend error text or partial totals. Reduce the window before retrying.

Retained data and eventually consistent indexes are not an atomic snapshot; late events and updates can change later results. Unknown/missing suppression data is not permission to resend. Do not bypass suppressions or automatically resend based on these APIs.

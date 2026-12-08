# Email send retries

Simply Send can manage eligible temporary server errors that happen while it processes an email send. This guide explains when retries apply, what the caller receives, and how to find the final result.

## Scope

The feature applies to eligible API and supported SMTP submissions that fail with a `5xx` error during the send phase. When automatic retry is enabled, Simply Send may retry unresolved recipients whose provider acceptance could not be confirmed. An ambiguous retry can produce a duplicate. If the API returns `DELIVERY_AMBIGUOUS`, check Email Events before resending. Invalid requests such as malformed addresses and other `4xx` responses are excluded.

Not every `5xx` can be captured. If Simply Send cannot safely capture the request for managed handling, the original error is returned. Marketing messages already being processed by a marketing queue are outside this retry flow.

## Retry modes

- **Disabled:** the send error is returned to the caller. You can decide whether to submit the request again.
- **Automatic retry:** Simply Send retries eligible failures within the configured attempt limit and deadline.
- **Manual review and retry:** Simply Send saves the failed email for review. A user with permission can inspect it and start a retry.

An administrator can set the global default retry mode for workspaces. A user with permission can override it in a workspace’s configuration settings.

## API response when Simply Send accepts a retry

If Simply Send captures the failed request successfully, the API returns `202 Accepted` with a pending status and an `emailId` for each pending recipient. Simply Send then manages the configured retry or review process.

Do not resubmit an accepted request. Use the recipient's email ID to find their record in Email Events. If retry handling is disabled, the original send error is returned.

Transactional responses include the email ID for sent and pending recipients. A failed entry in a partial response may lack an ID. Successful marketing responses include `data.jobId`, including requests accepted for retry or review. Pending marketing recipients also get an `emailId`. Ordinary queued marketing recipients may omit it.

For SMTP submissions, the relay includes the dispatcher result in its success response text. That text can contain email IDs when supplied by the dispatcher, but SMTP clients vary in how they expose it. An accepted response for retry does not mean delivery has occurred; do not resubmit it while Simply Send manages the retry.

```http
HTTP/1.1 202 Accepted
```

```json
{
  "success": true,
  "data": {
    "status": "pending",
    "recipients": [{ "email": "recipient@example.com", "role": "to", "status": "pending", "emailId": "email_..." }]
  }
}
```

## Attempts and content retention

Automatic retry settings allow 2–10 total attempts, including the original send, and a 1–60 minute deadline. The default is 10 total attempts within 10 minutes. Processing stops when the provider accepts the email, the attempt limit is reached, or the deadline passes.

Manual review keeps the captured content available while it awaits review. By default, captured content is deleted when retry processing ends. The optional five-day retention setting keeps it for audit, including after a successful send.

## Find the result

Open the workspace’s Email Events page and search for the email ID from the accepted response. The same email record is updated throughout retry processing:

- While automatic retries are pending, its status is **Retrying**.
- In manual mode, open the details panel to review the captured email and choose **Retry**.
- After a successful retry, the email record and its delivery events show the result.
- If attempts are exhausted or the deadline passes, the record is marked **Failed** and a final failure event is published. You can then decide whether to retry it yourself.

Email events can take a short time to appear after processing. Refresh Email Events or the email details panel if the latest status is not visible yet.

## Before resubmitting

If the API returned `202 Accepted`, do not submit the same email again while Simply Send is retrying or holding it for review. Wait for the final status in Email Events. If the API returned an error, check the email record when available before retrying, in case Simply Send accepted the request for managed retry.

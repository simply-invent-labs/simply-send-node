# API errors and remedies

This guide summarizes errors returned by the public Simply Send APIs. Each REST API endpoint page shows success and failure response examples beside its request. The [API Error Codes reference](https://simplysend.dev/docs/api/errors) is the canonical detailed table; select the same region as your account when using the API reference.

## Response formats

Transactional and marketing send, Web Setup, and deliverability APIs use a structured error response:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_ARGUMENT",
    "message": "The request field is invalid"
  }
}
```

Some older endpoints use a simpler response body. Read the HTTP status and message along with the code. Messages may identify a specific field, resource, or limit.

The API returns a numeric HTTP status in addition to its string error code. The canonical reference lists the numeric status for each error code; a code used by more than one endpoint can have a different status by endpoint. The SDK throws `SimplySendHttpError` for non-2xx HTTP responses. Inspect `statusCode`, `body`, and `reasonCode`; `reasonCode` exposes the code returned in `error.code`. Local parameter validation throws `SimplySendValidationError` and includes the invalid `field` when known.

## HTTP statuses

| Status | Meaning and remedy |
| --- | --- |
| `400` | Invalid body, field, parameter, or field combination. Correct the field named in the response. |
| `401` | Missing or invalid API key. Use an active key of the right type and region. |
| `403` | Key, role, workspace, subscription, or sending state does not permit the operation. Check permissions and account settings; contact support if unexpected. |
| `404` | Route or resource is missing. Check the path, ID, and authenticated workspace. |
| `409` | Current resource state conflicts with the request, or a duplicate request is in progress. Refresh state; sends should reuse the same idempotency key. |
| `413` | Request exceeds an endpoint or gateway size limit. Reduce the payload; upload transactional attachments separately. |
| `429` | Rate limit or resource quota exceeded. Back off for rate limits; inspect quota details for resource limits. |
| `5xx` | Service or dependency failure. Retry safe reads with backoff. Before retrying a send, inspect Email Events and reuse its idempotency key. |

## Interpreting error codes

Simply Send API error codes use uppercase letters and underscores, such as `MISSING_EMAIL` and `FINAL_MIME_SIZE_EXCEEDED` on staged attachment requests. Standard OAuth errors such as `invalid_request` keep their lowercase protocol spelling. The SDK exposes the code as returned by the API.

The online reference lists each returned error code on its own row, with a code-specific meaning and remedy. Dashboard links in that table follow the region selected in the documentation menu. Use the HTTP status and full response message with the code; the same code may include request-specific details in its message.

`DELIVERY_AMBIGUOUS` (HTTP `502` or `503`) means provider acceptance could not be confirmed for a recipient or staged submission. The SDK exposes it as `SimplySendHttpError.reasonCode`. Check Email Events before resending. If you retry, reuse the original idempotency key.

`SENDING_PAUSED` (HTTP `403`) means sending is disabled for the workspace, including account suspension or payment-related holds. Resolve the account notice or contact support if the pause is unexpected.

The send error reference also covers missing compliance templates, inactive or missing marketing groups, sender-domain verification and use-case mismatches, daily tier and credit limits, marketing unsubscribe-header validation, detailed attachment validation, staged attachment submission state, and idempotency-key lookup failures. Use the error-code reference for each returned `reasonCode`, its HTTP status, and the endpoint-specific remedy.

For safe send recovery, use the [email send retry guide](https://simplysend.dev/docs/guide/troubleshooting/email-send-retries). Never include API keys or email body content in support requests.

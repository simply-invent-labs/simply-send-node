# API timestamp formats

The API reference uses ISO 8601 date-time strings in UTC, such as `2026-12-18T19:00:00.000Z`, for the following response fields:

- Email template create, list, get, update, and delete: `createdAt` and `updatedAt`.
- Webhook create, list, get, update, and delete: `createdAt` and `updatedAt`.
- Transactional attachment authorization: `expiresAt`.
- Domain group create, list, get, and update: `createdAt` and `updatedAt`. The reference already showed ISO strings for these fields.

The existing backend currently produces Unix milliseconds for these fields, including domain group responses whose examples already showed ISO strings. Returning ISO strings requires coordinated backend and SDK changes; verify deployed behavior before publishing this contract. Internal TTL and key representations may continue to use numeric timestamps where required.

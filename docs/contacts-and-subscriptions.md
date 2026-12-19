# Contacts and subscription memberships

Create a contact with at least one non-blank `firstName` or `lastName`, or a non-empty `emails`, `phones`, or `addresses` array. Email and phone entries can be strings or objects with a required `value` and optional `label` and `preferred`. Address objects require `lines` and `country`, with optional `city`, `region`, `postalCode`, `label`, and `preferred`. The profile and any supplied details are created atomically. Use the returned `contactId` for contact requests. Contact details are in `contact.details`. A contact response can include email and phone details with `detailKey`, `normalizedValue`, `label` and `preferred`, alongside address details with `detailKey`, `lines`, `city`, `region`, `postalCode`, `country`, `label`, and `preferred`.


Use a JSON object for custom fields, for example `"customFields": {"favorite_genre": "mystery", "interest_in_books": true}`. Each name on the left, such as `favorite_genre`, is a workspace custom field key; the value on the right is the value to save.

Use a JSON array for tags, for example `"tags": ["customers", "newsletter"]`. Spaces within a tag are allowed. Leading and trailing whitespace is trimmed, and exact duplicates are removed. A contact can have up to 50 tags of 1–64 characters each, with no control characters. An update replaces the tag list; use an empty array to clear it.

A create request can include objects such as:

```json
{
  "emails": [{"value": "alex@example.com", "label": "Home", "preferred": true}],
  "phones": [{"value": "+12025550123", "label": "Mobile", "preferred": true}],
  "addresses": [{"lines": ["100 Example Street"], "city": "Seattle", "region": "WA", "postalCode": "98101", "country": "US", "label": "Home", "preferred": true}]
}
```

Update `firstName`, `lastName`, `tags`, and `customFields` with `PATCH /web-setup/contacts/{contactId}`, supplying only fields to change as top-level attributes. This operation changes contact fields only. The response includes contact details for reference; it does not change emails, phone numbers, or addresses. Tags and custom fields replace their entire existing values. A contact detail is an email address, phone number, or postal address associated with a contact. A contact can have multiple details, each identified by its `detailKey` within that contact. Manage individual email, phone, and postal details through `POST /web-setup/contacts/{contactId}/details` and `GET`, `PATCH`, or `DELETE /web-setup/contacts/{contactId}/details/{detailKey}`. URL-encode the detail key in the path. A successful detail deletion returns HTTP 200 with `success: true`, a deletion message in `data.message`, and the deleted detail in `data.detail`, using the same detail shape as retrieval. Each operation succeeds atomically. Changing an email or phone value returns a new detail key. An email that owns subscriptions must have those memberships resolved before it can be changed or removed.


To add an individual contact detail, use a `type` and the fields for that type:

```json
{"type":"email","value":"alex@example.com","label":"Home","preferred":true}
{"type":"phone","value":"+12025550123","label":"Mobile","preferred":true}
{"type":"address","lines":["100 Example Street"],"city":"Seattle","region":"WA","postalCode":"98101","country":"US","label":"Home","preferred":true}
```

A successful addition returns HTTP 201. Adding an email or phone already on the same contact returns HTTP 409 with `DETAIL_CONFLICT`. Each line is a separate request body. `type` is required and accepts "email", "phone", or "address". Email and phone require `value`; an address requires `lines` and `country`. `label` and `preferred` apply to all detail types.

To add an email to a subscription group, provide `contactId`, an `email` or `detailKey`, and nested `consent` with `method` and `details`. The email must belong to the selected contact. Supported direct methods are `single_opt_in`, `imported`, `web_form`, and `other`. Double opt-in requires a verified confirmation flow. Adding a membership does not remove suppression records.

List group subscriptions with `limit` and `cursor`, and pass `data.nextCursor` to retrieve the next page. Find a subscription using its group and email. Membership responses contain `groupId`, `contactId`, `detailKey`, `email`, `isActive`, `joinedAt`, `updatedAt`, and nested `consent`. Inactive records can include `leftAt` and `leaveReason`. Administrative deactivation does not create a suppression. Reactivation requires the applicable confirmation flow.

Subscription groups belong to a workspace. Group responses identify the workspace as `workspaceId`; `subscriptionGroupId` identifies the group.

For group listing through the Web Setup API, pass a response's `data.nextCursor` as the `cursor` query parameter. The default page limit is 50. Group creation requires `name`; any supplied compliance templates must exist, have the correct type, and be approved. Deleting a non-default, non-system group starts background deletion and returns HTTP 202.

Subscription consent is the nested `consent` returned on a membership. 

## API reference

Successful responses use the HTTP status code and a JSON envelope with `success: true` and `data`. The `data` object includes a `message` describing the result, followed by operation-specific details.

The endpoint pages describe each request parameter, including nested contact details and subscription consent fields.

The [Contacts API](https://simplysend.dev/docs/api/contacts) and [Subscriptions API](https://simplysend.dev/docs/api/subscriptions) describe the request and response contracts, including exact lookup, contact deletion jobs, and subscription ownership.

- Contacts retain a stable `contactId`. `POST /web-setup/contacts/lookup` accepts an exact email or phone and may return several contacts.
- `POST /web-setup/contacts/subscription-groups/{groupId}/subscriptions/lookup` finds a subscription by email within a group using `{"type":"email","value":"person@example.com"}`. Each group has at most one subscription for a normalized email. Creation selects the owner using `contactId` plus either the email or the contact's `detailKey`. Individual subscription lookup, update, and deletion use `type` and `value` in JSON. Email is the supported subscription destination type.
- `DELETE /web-setup/contacts/subscription-groups/{groupId}/subscriptions` removes one membership identified by `{"type":"email","value":"person@example.com"}` in the JSON body and returns HTTP 200 with a message and the deleted membership snapshot in `data.subscription`.
- `DELETE /web-setup/contacts/subscription-groups/{groupId}/subscriptions/all` initiates background removal of every subscription in that group. HTTP 202 returns the deletion job and a Location header. Poll `GET /web-setup/contacts/subscription-groups/{groupId}/subscriptions/deletion-jobs/{jobId}` for status and counts; acceptance does not confirm completed deletion. The contact delete-all job uses its own `GET /web-setup/contacts/deletion-jobs/{jobId}` endpoint. Contact profiles, the group, and recipient suppressions remain.
- `DELETE /web-setup/contacts` accepts a JSON list of 1–100 contact IDs and returns a result for each contact, including the deleted contact snapshot on success. An empty list is rejected. `DELETE /web-setup/contacts/all` starts an asynchronous deletion job in the authenticated workspace. The `Location` header identifies the status endpoint. Contact deletion removes the contact's subscriptions and preserves suppressions.

Delete responses for domains, domain groups, templates, compliance templates, and webhooks include the deleted resource details in the `data` object. For background subscription group deletion, HTTP 202 returns the target and queued status; completion occurs asynchronously.

## Pagination

List endpoints accept `limit` and `cursor`. The default limit is 50 and the maximum is 100 for contacts, subscription groups, subscriptions, domains, domain groups, email templates, compliance templates and webhooks. Pass the exact `data.nextCursor` from the previous response as `cursor` with the same workspace and filters. A null `nextCursor` means that there are no more pages. A filtered page may be empty while still returning a continuation cursor.

```ts
const firstPage = await client.domains.list({ limit: 50 });
const cursor = firstPage.data.nextCursor;
if (cursor) {
  const nextPage = await client.domains.list({ limit: 50, cursor });
  console.log(nextPage.data.domains);
}
```

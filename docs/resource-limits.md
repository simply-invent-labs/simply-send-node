# Resource limits guide

Resource limits control how many items a workspace can create or retain, including domains, API keys, contacts, and webhooks. They are separate from email sending tiers and daily email limits. See the [Email Rate Limits guide](https://simplysend.dev/docs/guide/rate-limits) for sending speed and volume.

The values below are defaults per workspace. An assigned limit can differ, and feature eligibility, permissions, verification, and approval requirements still apply. Paid resource limits may be increased based on email volume or at an additional cost.

| Resource | Free default | Paid starting limit |
| --- | ---: | ---: |
| Custom domains | 1 | 2 |
| Domain groups | 5 | 25 |
| Transactional API keys | 1 | 2 |
| Marketing API keys | 1 | 2 |
| Web Setup API keys | 1 | 1 |
| SMTP credentials | 0 | 1 |
| Email templates | 10 | 100 |
| Compliance templates | 3 | 10 |
| Webhooks | 5 | 25 |
| Campaigns | 5 | 25 |
| Workflows | 5 | 25 |
| Contacts | 5,000 | 25,000 |
| Subscription groups | 10 | 50 |
| Contacts per subscription group | 5,000 | 25,000 |
| Segments | 0 | 50 |
| Custom fields | 5 | 25 |
| Active secret-sharing links | 0 | 25 |
| Supabase connections | 1 | 5 |
| Workspace members, including the owner | 1 | 1 |

Creating or emailing one-time secret-sharing links requires a Paid or Enterprise plan. Existing links can still be retrieved or revoked after a downgrade until they expire or are used. SMTP requires an eligible paid workspace and activation. Segment creation requires Paid or Enterprise. Workflows are in beta; Free access is promotional and depends on workspace availability. Team and workspace expansion is subject to eligibility and workspace overrides. Mailbox receiving requires an eligible Paid or Enterprise workspace; the Paid starting limit is 10 mailboxes per workspace. Received email and other usage may incur charges. Enterprise defaults and assigned limits can differ.

To check the current values, sign in to your region, select the workspace, and open **Account → Usage & Limits**. Compare the Usage, Default, and assigned Limit columns. Account access requires the appropriate permissions.

To request an increase, select **Request Increase** for the resource, copy the draft, and open support from the panel. Paste the draft into a support ticket and add the desired limit and your reason. Requests are reviewed, and increases are not automatic; confirm eligibility and any applicable charges during the request.

At a resource limit, creation can be blocked until capacity is available or the assigned limit is increased. Review usage, remove unneeded resources, or request an increase. See the [Resource Limits guide](https://simplysend.dev/docs/guide/resource-limits) for more information.

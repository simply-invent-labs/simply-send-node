# Regions and regional account setup

Public signup is available in four independent Simply Send installations:

- Australia (Sydney), `au`: https://au-app.simplysend.dev/sign-up
- Canada (Central), `ca`: https://ca-app.simplysend.dev/sign-up
- Europe (Frankfurt), `eu`: https://eu-app.simplysend.dev/sign-up
- United States (East), `us`: https://app.simplysend.dev/sign-up

Each region requires a separate account and fresh setup of workspaces, domains, contacts, templates, and integrations. Accounts, credentials, subscriptions, and email history do not transfer automatically when you switch regions.

When adding an existing domain in another region, follow that regional portal’s verification instructions. Some DNS records may be reusable, but most need to be added or updated. Retain records required by any region you still use. Contact [support](https://simplysend.dev/support) before migrating so we can help plan the move and review the setup steps.

## SDK configuration

All three clients accept the same optional `region` setting:

```typescript
import { SimplySendTransactionalClient, SimplySendMarketingClient, SimplySendWebSetupClient } from 'simplysend';

const config = {
  accountId: process.env.SIMPLYSEND_ACCOUNT_ID!,
  apiKey: process.env.SIMPLYSEND_API_KEY!,
  region: 'au' as const,
};

// Use the appropriate regional API key for each client.
const transactional = new SimplySendTransactionalClient(config);
const marketing = new SimplySendMarketingClient({ ...config, apiKey: process.env.SIMPLYSEND_MARKETING_API_KEY! });
const resources = new SimplySendWebSetupClient({ ...config, apiKey: process.env.SIMPLYSEND_WEB_SETUP_API_KEY! });
```

Valid values are `us`, `au`, `ca`, and `eu`. Omitting `region` selects the U.S. `.dev` endpoints. Invalid region values fail before making a request. An explicit `baseUrl` overrides the selected endpoint, which remains useful for testing. There is no automatic geographic routing or cross-region fallback.

The `region` option requires SDK 7.0.0 or later. Before upgrading to that release, use `baseUrl` with the endpoint shown in the online API reference for your selected region. Include `/web-setup/` for the Web Setup client.

## API endpoints

Open the [API reference](https://simplysend.dev/docs/api) and choose your account’s country and location in the documentation navbar. Endpoint displays and copied code examples update together. This keeps the endpoint definitions in one place.

Use the selected region’s account ID and API key. Keep the documented request paths and authentication headers. For older SDK releases, use the selected API origin as `baseUrl`; the Web Setup client needs the `/web-setup/` path included. The U.S. `.email` endpoints remain available as explicit `baseUrl` values.

## Regional data handling

Core regional account and workspace records, including suppression records, are stored in their respective installations.

Regional storage is not a promise that every service or request stays inside the region. SMTP currently passes through a U.S.-hosted bridge to the selected regional backend; preview images use a global CDN. External AI, support, billing, and customer-selected integrations can involve processing outside the chosen region. Consult the current [Privacy Policy](https://simplysend.dev/legal/privacy) and [DPA](https://simplysend.dev/legal/dpa).

## SMTP and automation connections

Use the SMTP hostname and credentials displayed in your regional portal. Regional SMTP clients must send the configured hostname using TLS SNI, including with STARTTLS; do not substitute an IP address. Port 465 uses TLS immediately; port 587 uses STARTTLS. Both certificate types are negotiated automatically. SMTP traffic currently transits the United States before reaching the selected regional workflow.

The updated Zapier integration provides an Account region selector. Use a separate connection and the matching regional credentials for each region. Existing connections without a region retain U.S. behavior. Availability in Zapier depends on release of the updated integration.

Domain setup IDs are discovered through `client.domains.getUseCases()`. Each entry contains only `id`, `useCase`, `useCaseName`, `description` and `canSendEmail`. Pass the returned `id` unchanged when creating a domain; older hardcoded IDs are no longer accepted for new domain creation. Existing domains are unchanged.

/** Regional installation for accounts, API keys, and resources. Defaults to U.S. */
export type SimplySendRegion = 'us' | 'au' | 'ca' | 'eu';

/**
 * Configuration for the SimplySend Transactional Client.
 */
export interface SimplySendTransactionalConfig {
  /** Account region. Use credentials created in the same region. Defaults to 'us'. */
  region?: SimplySendRegion;
  /**
   * Your unique SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account). Required.
   */
  accountId: string;

  /**
   * The SimplySend API Key for transactional sending (tapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys). Required.
   */
  apiKey: string;

  /**
   * Optional custom API base URL. Overrides the endpoint selected by region.
   */
  baseUrl?: string;
}

/**
 * Configuration for the SimplySend Marketing Client.
 */
export interface SimplySendMarketingConfig {
  /** Account region. Use credentials created in the same region. Defaults to 'us'. */
  region?: SimplySendRegion;
  /**
   * Your unique SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account). Required.
   */
  accountId: string;

  /**
   * The SimplySend API Key for marketing sending (mapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys). Required.
   */
  apiKey: string;

  /**
   * Optional custom API base URL. Overrides the endpoint selected by region.
   */
  baseUrl?: string;
}

/**
 * Configuration for the SimplySend Web Setup / Resource Management Client.
 */
export interface SimplySendWebSetupConfig {
  /** Account region. Use credentials created in the same region. Defaults to 'us'. */
  region?: SimplySendRegion;
  /**
   * Your unique SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account). Required.
   */
  accountId: string;

  /**
   * The SimplySend API Key for resource setup management (wapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys). Required.
   */
  apiKey: string;

  /**
   * Optional custom API base URL including /web-setup/. Overrides region.
   */
  baseUrl?: string;
}

/**
 * Interface representing a file attachment.
 */
export interface Attachment {
  /**
   * The name of the file (e.g. 'invoice.pdf'). Required.
   */
  name: string;

  /**
   * The MIME content type of the file (e.g. 'application/pdf'). Required.
   */
  contentType: string;

  /**
   * File content as a base64 encoded string OR a raw Buffer. Required.
   * If a Buffer is provided, the SDK keeps it as raw bytes for staged uploads or
   * automatically Base64-encodes it when using the legacy inline send path.
   */
  content: string | Buffer;
}

/**
 * Payload structure for sending a transactional email.
 */
export interface SendTransactionalEmailRequest {
  /**
   * Recipient email address(es). Can be a single string (comma-separated if multiple) or an array of strings.
   * At least one of to, cc, or bcc is required. Mixing bcc with to or cc requires the workspace configuration to be enabled.
   */
  to?: string | string[];

  /**
   * Email subject line. Required.
   */
  subject: string;

  /**
   * HTML body content of the email. Required.
   */
  html: string;

  /**
   * Sender email address. Must be from one of your verified sending domains. Required.
   */
  from: string;

  /**
   * Optional app, service, device, or instance identifier shown on email events. Do not include personal, confidential, or sensitive information. 1-128 alphanumeric characters.
   */
  tag?: string;

  /**
   * CC recipient email address(es). Can be a single string or an array of strings. Optional.
   * Mixing cc with bcc requires the workspace configuration to be enabled.
   */
  cc?: string | string[];

  /**
   * BCC recipient email address(es). Can be a single string or an array of strings. Optional.
   * Bcc-only sends are allowed by default. Mixing bcc with to or cc requires the workspace configuration to be enabled.
   */
  bcc?: string | string[];

  /**
   * Reply-To email address. Optional.
   */
  replyTo?: string;

  /**
   * Optional plain text fallback version of the email body. Optional.
   */
  text?: string;

  /**
   * Enable click redirection tracking (defaults to false). Optional.
   */
  enableClickTracking?: boolean;

  /**
   * Enable open tracking pixel injection (defaults to false). Optional.
   */
  enableOpenTracking?: boolean;

  /**
   * Optional custom SMTP headers. Optional.
   */
  headers?: Record<string, string>;

  /**
   * Custom template variables to replace in compile patterns. Optional.
   */
  templateVariables?: Record<string, any>;

  /**
   * List of email attachments. Optional.
   */
  attachments?: Attachment[];

  /**
   * Unique UUID string to identify this request for idempotency. Optional.
   */
  idempotencyKey?: string;
}

/**
 * Payload structure for sending a marketing email.
 */
export interface SendMarketingEmailRequest {
  /**
   * Recipient email address(es). Can be a single string or an array of strings. Required.
   * Note: BCC and CC are not supported for marketing emails. Use the "to" field only.
   */
  to: string | string[];

  /**
   * Email subject line. Required.
   */
  subject: string;

  /**
   * HTML body content of the email. Required.
   */
  html: string;

  /**
   * Sender email address. Must be from one of your verified sending domains. Required.
   */
  from: string;

  /**
   * Optional app, service, device, or instance identifier shown on email events. Do not include personal, confidential, or sensitive information. 1-128 alphanumeric characters.
   */
  tag?: string;

  /**
   * Subscription Group ID (or Contact List ID) associated with the marketing send.
   * Optional. If omitted, global contact opt-in status will be verified directly.
   */
  subscriptionGroupId?: string;

  /**
   * Optional Campaign ID to attribute this send for campaign analytics. Optional.
   */
  campaignId?: string;

  /**
   * Optional plain text fallback version of the email body. Optional.
   */
  text?: string;

  /**
   * Optional custom SMTP headers. Must comply with unsubscribe headers (RFC 8058). Optional.
   */
  headers?: Record<string, string>;

  /**
   * Custom template variables to replace in compile patterns. Optional.
   */
  templateVariables?: Record<string, any>;

  /**
   * Enable click redirection tracking (defaults to false). Optional.
   */
  enableClickTracking?: boolean;

  /**
   * Enable open tracking pixel injection (defaults to false). Optional.
   */
  enableOpenTracking?: boolean;

  /**
   * Unique UUID string to identify this request for idempotency. Optional.
   */
  idempotencyKey?: string;
}

/**
 * Deterministic lifecycle outcome returned for a sandbox recipient.
 */
export type SandboxSimulationOutcome =
  | 'Delivery'
  | 'Bounce'
  | 'Complaint'
  | 'DeliveryDelay'
  | 'Open'
  | 'Click';

/**
 * Response returned from the transactional send email API.
 */
export interface SendTransactionalEmailResponse {
  /**
   * Indicates whether the transactional email dispatch request succeeded. Required.
   */
  success: boolean;

  /**
   * Object containing transaction details if the dispatch request was successful. Optional.
   */
  data?: {
    /** Retry state when the send is accepted for managed retry or review. */
    retryStatus?: string;
    /**
     * Confirmation status message. Optional.
     */
    message?: string;

    /**
     * Sender email address used. Required.
     */
    from: string;

    /**
     * Total number of recipients targeted (to + cc + bcc). Required.
     */
    totalRecipients: number;

    /**
     * Array of recipient metadata and sending roles. Required.
     */
    recipients: Array<{
      /** Email Events identifier for this recipient, when available. */
      emailId?: string;
      /**
       * Email address of the recipient. Required.
       */
      email: string;

      /**
       * Dispatch status for this recipient (e.g. 'sent', 'suppressed', 'failed', or 'pending'). Required.
       */
      status: string;

      /**
       * Role of the recipient (e.g. 'to', 'cc', 'bcc'). Required.
       */
      role: string;

      /**
       * Unique tracking message identifier generated for this recipient's email.
       * Each recipient gets a distinct messageId. Optional.
       */
      messageId?: string;

      /**
       * Deterministic sandbox outcome for this recipient. Present for sandbox sends.
       */
      outcome?: SandboxSimulationOutcome;
    }>;

    /**
     * Aggregated send status (e.g., 'sent', 'partial', 'suppressed', or 'pending'). Required.
     */
    status: string;

    /**
     * Whether this was accepted by the sandbox simulator instead of being delivered externally.
     */
    simulated?: boolean;

    /**
     * The sending environment. Sandbox responses return `sandbox`.
     */
    environment?: 'sandbox';
  };

  /**
   * Error message if the transaction failed. Optional.
   */
  error?: string;

  /**
   * System reason code representing the failure category. Optional.
   */
  reasonCode?: string;
}

/**
 * Response returned from the marketing send email API.
 */
export interface SendMarketingEmailResponse {
  /**
   * Indicates whether the marketing email dispatch request succeeded. Required.
   */
  success: boolean;

  /**
   * Object containing transaction details if the dispatch request was successful. Optional.
   */
  data?: {
    /** Retry state when the send is accepted for managed retry or review. */
    retryStatus?: string;
    /**
     * Confirmation status message. Optional.
     */
    message?: string;

    /**
     * Job ID for the marketing request, including sandbox and managed retry responses.
     */
    jobId: string;

    /**
     * Sender email address used. Required.
     */
    from: string;

    /**
     * Total number of recipients targeted. Required.
     */
    totalRecipients: number;

    /**
     * Array of recipient metadata and sending roles. Required.
     */
    recipients: Array<{
      /** Email Events identifier for this recipient, when available. */
      emailId?: string;
      /**
       * Email address of the recipient. Required.
       */
      email: string;

      /**
       * Dispatch status for this recipient (e.g. 'queued', 'suppressed', or 'pending'). Required.
       */
      status: string;

      /**
       * Role of the recipient (e.g. 'to'). Required.
       */
      role: string;

      /**
       * Deterministic sandbox outcome for this recipient. Present for sandbox sends.
       */
      outcome?: SandboxSimulationOutcome;
    }>;

    /**
     * Aggregated send status. Required.
     */
    status: string;

    /**
     * Campaign ID the send was attributed to, if provided. Optional.
     */
    campaignId?: string;

    /**
     * Subscription group ID the campaign was sent to, if provided. Optional.
     */
    subscriptionGroupId?: string;

    /**
     * Whether this was accepted by the sandbox simulator instead of being queued for delivery.
     */
    simulated?: boolean;

    /**
     * The sending environment. Sandbox responses return `sandbox`.
     */
    environment?: 'sandbox';
  };

  /**
   * Error message if the transaction failed. Optional.
   */
  error?: string;

  /**
   * System reason code representing the failure category. Optional.
   */
  reasonCode?: string;
}

// -------------------------------------------------------------
// Web Setup API Types
// -------------------------------------------------------------

/**
 * Represents a group of domains used for segregation.
 */
export interface DomainGroup {
  /**
   * The unique domain group identifier. Optional.
   */
  groupId?: string;

  /**
   * Name of the domain group. Required.
   */
  name: string;

  /**
   * Detailed description of the group's purpose. Optional.
   */
  description?: string;

  /**
   * Hex color code used to style group representation. Optional.
   */
  color?: string;

  /**
   * Icon representation name. Optional.
   */
  icon?: string;

  /**
   * Account owner ID. Optional.
   */
  ownerId?: string;
}

/**
 * Represents a sending domain configuration.
 */
export interface Domain {
  /**
   * Unique identifier of the sending domain. Optional.
   */
  domainId?: string;

  /**
   * The domain name (e.g. 'yourverifieddomain.com'). Required.
   */
  domain: string;

  /**
   * The associated target setup use-case identifier. Optional.
   */
  useCaseId?: string;

  /**
   * The domain group identifier this domain is assigned to. Optional.
   */
  groupId?: string;

  /**
   * Verification status of the domain configuration (e.g., 'verified', 'pending'). Optional.
   */
  status?: string;

  /**
   * The DNS verification records required to verify this domain. Optional.
   */
  dnsRecords?: DnsRecord[];
}

/**
 * Represents a required DNS record for domain verification.
 */
export interface DnsRecord {
  /**
   * DNS record type (e.g. 'TXT', 'CNAME', 'MX'). Required.
   */
  type: string;

  /**
   * Host name/record key prefix. Required.
   */
  name: string;

  /**
   * Required value or target of the record. Required.
   */
  value: string;

  /**
   * Verification status of this specific record (e.g. 'verified', 'pending'). Required.
   */
  status: string;

  /**
   * Priority field (applicable for MX records). Optional.
   */
  priority?: number;
}

/** Standard response returned when a domain feature is configured. */
export interface DomainFeatureConfigurationResponse {
  success: boolean;
  data: {
    clickTrackingEnabled?: boolean;
    inboxEnabled?: boolean;
    inboxSubdomain?: string;
    inboxVerified?: boolean;
    message: string;
  };
}

/** Standard response returned after checking a domain feature's DNS record. */
export interface DomainFeatureVerificationResponse {
  success: boolean;
  data: {
    feature: string;
    verified: boolean;
    dnsMatchesLive: boolean;
    message: string;
  };
}

/**
 * Represents a subscription list or contact group.
 */
export interface SubscriptionGroup {
  /**
   * Unique subscription group identifier.
   */
  subscriptionGroupId?: string;


  /**
   * Name of the group. Required.
   */
  name: string;

  /**
   * Brief description of the audience group. Optional.
   */
  description?: string;
}

/**
 * Represents a global directory contact.
 */
export interface ContactDetailMetadata {
  label?: string | null;
  preferred?: boolean;
}

export interface ContactMethodInput extends ContactDetailMetadata {
  value: string;
}

export interface ContactAddressInput extends ContactDetailMetadata {
  lines: string[];
  country: string;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
}

export type CreateContactDetailRequest =
  | (ContactMethodInput & { type: 'email' | 'phone' })
  | (ContactAddressInput & { type: 'address' });
export type UpdateContactDetailRequest = Partial<ContactMethodInput> | Partial<ContactAddressInput>;
export type ContactDetail = {
  detailKey: string;
  label: string | null;
  preferred: boolean;
  createdAt: string;
  updatedAt: string;
} & ({ type: 'email' | 'phone'; normalizedValue: string } |
  (Required<ContactAddressInput> & { type: 'address' }));

export interface Contact {
  contactId: string;
  workspaceId: string;
  firstName: string | null;
  lastName: string | null;
  customFields: Record<string, unknown>;
  tags: string[];
  source: string;
  details: ContactDetail[];
  createdAt: string;
  updatedAt: string;
}

export interface UpdateContactRequest {
  firstName?: string | null;
  lastName?: string | null;
  customFields?: Record<string, unknown>;
  tags?: string[];
}

export interface CreateContactRequest extends UpdateContactRequest {
  source?: string;
  emails?: Array<string | ContactMethodInput>;
  phones?: Array<string | ContactMethodInput>;
  addresses?: ContactAddressInput[];
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T & { message: string; nextCursor: string | null };
}

export type ListDomainsResponse = PaginatedResponse<{ domains: Domain[]; total: number }>;
export type ListDomainGroupsResponse = PaginatedResponse<{ groups: DomainGroup[]; total: number }>;
export type ListWebhooksResponse = PaginatedResponse<{ webhooks: Webhook[]; count: number }>;

export interface PageQuery {
  limit?: number;
  cursor?: string;
}

export interface ContactLookupRequest extends PageQuery {
  type: 'email' | 'phone';
  value: string;
}

export type SubscriberRequest = {
  contactId: string;
  consent: { method: 'single_opt_in' | 'imported' | 'web_form' | 'other'; details: string };
} & ({ email: string; detailKey?: never } | { detailKey: string; email?: never });

export interface SubscriptionSelector {
  type: 'email';
  value: string;
}

export interface SubscriberResponse {
  detailKey: string;
  groupId: string;
  contactId: string;
  email: string;
  isActive: boolean;
  joinedAt: string;
  updatedAt: string;
  consent: { method: string; details: string | Record<string, unknown> | null; timestamp: string; ipAddress: string | null; userAgent: string | null } | null;
  leftAt?: string;
  leaveReason?: string;
}

export interface ContactResponse<T extends object> {
  success: boolean;
  data: T & { message: string };
}

export type ListContactsResponse = ContactResponse<{ contacts: Contact[]; nextCursor: string | null }>;
export type GetContactResponse = ContactResponse<{ contact: Contact }>;
export type UpsertContactResponse = GetContactResponse;
export type ContactDetailResponse = ContactResponse<{ detail: ContactDetail }>;
export type DeleteContactResponse = ContactResponse<{
  results: Array<{ contactId: string; deleted: true; contact: Contact } |
    { contactId: string; deleted: false; error?: string }>;
}>;

export interface ContactDeletionJob {
  jobId: string;
  status: 'queued' | 'running' | 'completed' | 'partial_failure' | 'failed';
  requestedAt: string;
  completedAt?: string;
  deleted: number;
  failed: number;
}

export type ContactDeletionJobResponse = ContactResponse<{ job: ContactDeletionJob }>;
export type SubscriptionDeletionJobResponse = ContactResponse<{ job: ContactDeletionJob & { groupId: string } }>;

export interface ListSubscriptionGroupsResponse {
  success: boolean;
  data: {
    groups: SubscriptionGroup[];
    count: number;
    nextCursor: string | null;
  };
}

export interface GetSubscriptionGroupResponse {
  success: boolean;
  data: {
    group: SubscriptionGroup & {
      userId: string;
      isActive: boolean;
      totalSubscribers: number;
      activeSubscribers: number;
      createdAt: string;
      updatedAt: string;
      importStatus: string | null;
      isDefault: boolean;
      isSystem: boolean;
      tags?: string[];
      allowedTemplateIds?: string[];
      unsubscribeTemplateId?: string;
      reportAbuseTemplateId?: string;
      companyAddressTemplateId?: string;
    };
  };
}

export interface CreateSubscriptionGroupResponse {
  success: boolean;
  data: {
    group: SubscriptionGroup & {
      subscriptionGroupId: string;
      userId: string;
      createdAt: string;
      updatedAt: string;
      isActive: boolean;
    };
  };
}

export interface UpdateSubscriptionGroupResponse {
  success: boolean;
  data: {
    group: SubscriptionGroup;
  };
}

export interface DeleteSubscriptionGroupResponse {
  success: boolean;
  data: {
    message: string;
  };
}

export type ListSubscribersResponse = ContactResponse<{ subscriptions: SubscriberResponse[]; nextCursor: string | null }>;
export type AddSubscriberResponse = ContactResponse<{ subscription: SubscriberResponse }>;
export type DeleteSubscriberResponse = AddSubscriberResponse;

// -------------------------------------------------------------
// Deliverability Investigation API Types
// -------------------------------------------------------------

export type DeliverabilityAccountType = 'transactional' | 'marketing';

export interface DeliverabilitySummaryQuery {
  accountType?: DeliverabilityAccountType;
  from?: string;
  to?: string;
  statuses?: string[];
}

export interface DeliverabilitySummaryResponse {
  success: boolean;
  data: {
    accountType: DeliverabilityAccountType;
    from: string;
    to: string;
    counts: Record<string, number>;
    generatedAt: string;
  };
}

export interface AffectedRecipientsQuery {
  accountType?: DeliverabilityAccountType;
  status?: 'bounce' | 'complaint' | 'unsubscribe' | 'other';
  from?: string;
  to?: string;
  limit?: number;
  cursor?: string;
}

export interface DeliverabilityEvent {
  emailId?: string;
  recipientEmail?: string | null;
  timestamp: string;
  status: string;
  deliveryStatus?: string | null;
  messageId?: string | null;
  campaignId?: string | null;
  bounceType?: string | null;
  bounceSubType?: string | null;
  diagnosticCode?: string | null;
  complaintFeedbackType?: string | null;
  suppressionReason?: string | null;
}

export interface AffectedRecipientsResponse {
  success: boolean;
  data: {
    accountType: DeliverabilityAccountType;
    status: string;
    from: string;
    to: string;
    recipients: DeliverabilityEvent[];
    nextCursor: string | null;
  };
}

export interface InvestigateRecipientRequest {
  /** Recipient email sent in the POST body; it is never included in the URL. */
  email: string;
  accountType?: DeliverabilityAccountType;
  limit?: number;
  cursor?: string;
}

export interface InvestigateRecipientResponse {
  success: boolean;
  data: {
    accountType: DeliverabilityAccountType;
    recipientEmail: string;
    window: { from: string; to: string };
    currentSuppression: {
      reason: string | null;
      bounceType: string | null;
      complaintFeedbackType: string | null;
      updatedAt: string | number | null;
    } | null;
    last30Days: {
      sent: number;
      delivered: number;
      bounced: number;
      complained: number;
      unsubscribed: number;
      suppressed: number;
      other: number;
    };
    messages: Array<{
      emailId?: string;
      timestamp: string;
      status: string;
      messageId?: string | null;
      campaignId?: string | null;
      deliveredAt?: string | null;
      errorMessage?: string | null;
    }>;
    nextCursor: string | null;
  };
}

/**
 * Represents an email HTML/text template design.
 */
export interface EmailTemplate {
  /**
   * Unique template identifier. Optional.
   */
  templateId?: string;

  /**
   * Human-readable template name. Required.
   */
  name: string;

  /**
   * Default subject line associated with this template. Optional.
   */
  subject?: string;

  /**
   * HTML layout code of the template. Required.
   */
  html: string;

  /**
   * Intended template usage type (e.g. 'transactional' or 'marketing'). Optional.
   */
  type?: 'transactional' | 'marketing';

  /**
   * Variables defined within the template. Optional.
   */
  variables?: Array<{
    /**
     * Variable key placeholder name. Required.
     */
    name: string;

    /**
     * Expected type (e.g. 'string', 'number'). Required.
     */
    type: string;

    /**
     * Whether this variable must be provided during compilation. Required.
     */
    required: boolean;
  }>;
}

/** Response returned when listing email templates. */
export interface ListEmailTemplatesResponse {
  success: boolean;
  data: {
    templates: EmailTemplate[];
    count: number;
    nextCursor: string | null;
  };
}

/**
 * Represents a legal compliance template (unsubscribe, report abuse, or company address).
 */
export interface ComplianceTemplate {
  /**
   * Unique template identifier. Optional on create.
   */
  templateId?: string;

  /**
   * Human-readable template name. Required.
   */
  name: string;

  /**
   * Compliance template type. Required.
   */
  type: 'unsubscribe' | 'report_abuse' | 'company_address';

  /**
   * Optional sending domain to associate this template with (e.g. acme.com).
   */
  domain?: string;

  /**
   * HTML content of the template. Required.
   */
  htmlContent: string;

  /**
   * Whether this is the default template for its type. Optional.
   */
  isDefault?: boolean;

  /**
   * Whether the template is active. Returned by the API.
   */
  isActive?: boolean;

  /**
   * Approval status. Returned by the API.
   */
  status?: 'approved' | 'pending-approval' | 'rejected';

  /**
   * Creation timestamp. Returned by the API.
   */
  createdAt?: string;

  /**
   * Last update timestamp. Returned by the API.
   */
  updatedAt?: string;
}

/**
 * Response wrapper returned when a compliance template is created, retrieved, or updated.
 */
export interface ComplianceTemplateResponse {
  success: boolean;
  data: {
    template: ComplianceTemplate;
  };
}

/**
 * Response wrapper returned when listing compliance templates.
 */
export interface ListComplianceTemplatesResponse {
  success: boolean;
  data: {
    templates: ComplianceTemplate[];
    count: number;
    nextCursor: string | null;
  };
}

/**
 * Response wrapper returned when deleting a compliance template.
 */
export interface DeleteComplianceTemplateResponse {
  success: boolean;
  data: {
    message: string;
    templateId: string;
  };
}

/**
 * Represents a webhook callback subscription.
 */
export interface Webhook {
  /**
   * Unique webhook subscription identifier. Optional.
   */
  webhookId?: string;

  /**
   * Target URL to receive POST event callbacks. Required.
   */
  url: string;

  /**
   * List of event types to trigger callbacks (e.g., 'delivery', 'bounce'). Required.
   */
  events: string[];

  /**
   * Optional description of the webhook callback purpose. Optional.
   */
  description?: string;
}

/**
 * Represents a domain configuration use case definition.
 */
export interface UseCase {
  /** Public regional identifier returned by the API, for example TX-AU-SYD-1. */
  id: string;
  useCase: 'tx' | 'mk';
  useCaseName: string;
  description: string;
  canSendEmail: boolean;
}

import { createHash } from 'node:crypto';
import { SimplySendError, SimplySendValidationError, SimplySendHttpError } from './errors';
import {
  SimplySendTransactionalConfig,
  SimplySendMarketingConfig,
  SimplySendWebSetupConfig,
  SimplySendRegion,
  SendTransactionalEmailRequest,
  SendTransactionalEmailResponse,
  SendMarketingEmailResponse,
  SendMarketingEmailRequest,
  DomainGroup,
  Domain,
  DnsRecord,
  DomainFeatureConfigurationResponse,
  DomainFeatureVerificationResponse,
  SubscriptionGroup,
  Contact,
  SubscriberRequest,
  SubscriberResponse,
  ListContactsResponse,
  GetContactResponse,
  UpsertContactResponse,
  DeleteContactResponse,
  ListSubscriptionGroupsResponse,
  GetSubscriptionGroupResponse,
  CreateSubscriptionGroupResponse,
  UpdateSubscriptionGroupResponse,
  DeleteSubscriptionGroupResponse,
  ListSubscribersResponse,
  AddSubscriberResponse,
  DeleteSubscriberResponse,
  EmailTemplate,
  ListEmailTemplatesResponse,
  ComplianceTemplate,
  ComplianceTemplateResponse,
  ListComplianceTemplatesResponse,
  DeleteComplianceTemplateResponse,
  Webhook,
  UseCase,
  DeliverabilitySummaryQuery,
  DeliverabilitySummaryResponse,
  AffectedRecipientsQuery,
  AffectedRecipientsResponse,
  InvestigateRecipientRequest,
  InvestigateRecipientResponse,
} from './types';

function regionalApiUrl(region: SimplySendRegion | undefined, api: 'tapi' | 'mapi' | 'wapi'): string {
  const selected = region ?? 'us';
  if (!['us', 'au', 'ca', 'eu'].includes(selected)) {
    throw new SimplySendValidationError('Region must be us, au, ca, or eu', 'region');
  }
  const origin = selected === 'us' ? `https://${api}.simplysend.email` : `https://${selected}-${api}.simplysend.dev`;
  return api === 'wapi' ? `${origin}/web-setup/` : origin;
}

function resourceIdSegment(value: string, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value === '.' || value === '..' || /[\\/?#%\x00-\x1F\x7F]/.test(value)) {
    throw new SimplySendValidationError(`Invalid ${field}`, field);
  }
  return encodeURIComponent(value);
}

// ============================================================================
// 1. SimplySendTransactionalClient
// ============================================================================

/**
 * Client for sending transactional emails via the SimplySend Transactional API (tapi).
 * Transactional emails are usually triggered automatically by user actions (e.g. OTPs, order receipts, alerts).
 */
export class SimplySendTransactionalClient {
  /**
   * The SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account).
   */
  private accountId: string;

  /**
   * The SimplySend API Key for transactional sending (tapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys).
   */
  private apiKey: string;

  /**
   * The base URL for the transactional API.
   */
  private emailApiUrl = 'https://tapi.simplysend.email';

  /**
   * Default HTTP request timeout in milliseconds (30 seconds).
   */
  private timeout = 30000;

  /**
   * Creates an instance of SimplySendTransactionalClient.
   * 
   * @param config The client configuration object.
   * @throws SimplySendValidationError If accountId or apiKey are missing.
   */
  constructor(config: SimplySendTransactionalConfig) {
    if (!config.accountId) {
      throw new SimplySendValidationError('Account ID (accountId) is required', 'accountId');
    }
    if (!config.apiKey) {
      throw new SimplySendValidationError('API Key (apiKey) is required', 'apiKey');
    }
    this.accountId = config.accountId;
    this.apiKey = config.apiKey;
    this.emailApiUrl = regionalApiUrl(config.region, 'tapi');
    if (config.baseUrl) {
      this.emailApiUrl = config.baseUrl;
    }
  }

  /**
   * Helper request wrapper for making HTTP calls using native fetch.
   * Handles timeouts, standard headers, and response status mapping.
   * 
   * @template T The expected JSON response model.
   * @param path The API endpoint path.
   * @param options HTTP method, body payload, and query parameters.
   * @returns Resolves to the typed response.
   */
  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: any;
      query?: Record<string, string>;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const base = this.emailApiUrl.endsWith('/') ? this.emailApiUrl : `${this.emailApiUrl}/`;
    const cleanedPath = path.startsWith('/') ? path.slice(1) : path;
    const url = new URL(cleanedPath, base);

    if (options.query) {
      Object.entries(options.query).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          url.searchParams.append(key, val);
        }
      });
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Api-Key': this.apiKey,
      'X-Id': this.accountId,
      ...options.headers,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url.toString(), {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        redirect: 'error',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      let responseData: any;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch {
        responseData = { error: responseText || 'Unknown response format' };
      }

      if (!response.ok) {
        throw new SimplySendHttpError(response.status, responseData);
      }

      return responseData as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new SimplySendError(`Request timed out after ${this.timeout}ms`);
      }
      if (error instanceof SimplySendError) {
        throw error;
      }
      throw new SimplySendError(`Network request failed: ${error.message}`);
    }
  }

  /**
   * Estimate final MIME size using the same conservative fixed and per-file
   * overhead used by the dispatcher, without first creating Base64 copies.
   */
  private estimateFinalMimeBytes(payload: SendTransactionalEmailRequest): number {
    const bodyBytes = Buffer.byteLength(payload.html, 'utf8')
      + Buffer.byteLength(payload.text || '', 'utf8')
      + Buffer.byteLength(payload.subject, 'utf8');
    const attachmentBytes = (payload.attachments || []).reduce((total, attachment) => {
      const rawBytes = Buffer.isBuffer(attachment.content)
        ? attachment.content.length
        : Buffer.byteLength(attachment.content, 'base64');
      return total + (4 * Math.ceil(rawBytes / 3)) + (4 * 1024);
    }, 0);
    return bodyBytes + attachmentBytes + (64 * 1024);
  }

  /**
   * Upload one attachment to its short-lived, object-scoped S3 URL.
   * Never include the signed URL in errors because it is a temporary credential.
   */
  private async uploadStagedAttachment(
    uploadUrl: string,
    requiredHeaders: Record<string, string>,
    content: Buffer,
  ): Promise<void> {
    let target: URL;
    try {
      target = new URL(uploadUrl);
    } catch {
      throw new SimplySendError('Attachment authorization returned an invalid upload URL');
    }
    if (target.protocol !== 'https:' || target.username || target.password) {
      throw new SimplySendError('Attachment authorization returned an invalid upload URL');
    }

    const controller = new AbortController();
    const uploadTimeout = 8 * 60 * 1000;
    const timeoutId = setTimeout(() => controller.abort(), uploadTimeout);

    try {
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: requiredHeaders,
        body: content as unknown as BodyInit,
        redirect: 'error',
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new SimplySendHttpError(response.status, {
          error: `Attachment upload failed with HTTP ${response.status}`,
          reasonCode: 'S3_ATTACHMENT_UPLOAD_FAILED',
        });
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new SimplySendError(`Attachment upload timed out after ${uploadTimeout}ms`);
      }
      if (error instanceof SimplySendError) throw error;
      throw new SimplySendError('Attachment upload failed due to a network error');
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Transparently authorize, upload, and send a large transactional message.
   */
  private async sendStagedEmail(
    body: Record<string, any>,
    payload: SendTransactionalEmailRequest,
  ): Promise<SendTransactionalEmailResponse> {
    const attachments = payload.attachments || [];
    const fileBytes = attachments.map((attachment) => Buffer.isBuffer(attachment.content)
      ? attachment.content
      : Buffer.from(attachment.content, 'base64'));
    const manifests = attachments.map((attachment, index) => ({
      name: attachment.name,
      contentType: attachment.contentType,
      sizeBytes: fileBytes[index].length,
      sha256: createHash('sha256').update(fileBytes[index]).digest('hex'),
    }));
    const requestHeaders = payload.idempotencyKey
      ? { 'Idempotency-Key': payload.idempotencyKey }
      : undefined;

    const authorization = await this.request<any>('attachments', {
      method: 'POST',
      body: { attachments: manifests },
      headers: requestHeaders,
    });
    const stagedSubmission = authorization?.data;
    // A completed Idempotency-Key may replay the original send response from
    // the authorization request before new upload URLs are issued.
    if (Array.isArray(stagedSubmission?.recipients)) {
      return authorization as SendTransactionalEmailResponse;
    }
    if (!stagedSubmission?.attachmentSubmissionId
      || !Array.isArray(stagedSubmission.attachmentUploads)
      || stagedSubmission.attachmentUploads.length !== attachments.length) {
      throw new SimplySendError('Attachment authorization returned an invalid upload manifest');
    }

    // Bound concurrent PUTs to avoid opening an unbounded number of sockets.
    const uploads = stagedSubmission.attachmentUploads;
    for (let offset = 0; offset < uploads.length; offset += 4) {
      const batch = uploads.slice(offset, offset + 4);
      const results = await Promise.allSettled(batch.map((upload: any, batchIndex: number) =>
        this.uploadStagedAttachment(
          upload.uploadUrl,
          upload.requiredHeaders,
          fileBytes[offset + batchIndex],
        ),
      ));
      const failedUpload = results.find((result) => result.status === 'rejected');
      if (failedUpload?.status === 'rejected') throw failedUpload.reason;
    }

    return this.request<SendTransactionalEmailResponse>('send', {
      method: 'POST',
      body: { ...body, attachmentSubmissionId: stagedSubmission.attachmentSubmissionId },
      headers: requestHeaders,
    });
  }

  /**
   * Namespaced transactional email API operations.
   */
  public readonly email = {
    /**
     * Sends a transactional email.
     * Uses inline Base64 attachments for small messages and transparently stages
     * larger transactional messages through direct-to-S3 uploads.
     * 
     * @param payload Transactional email request fields.
     * @returns A promise resolving to the send transaction details.
     * @throws SimplySendValidationError If local validation checks fail (e.g. missing recipient, subject, body, or invalid attachments).
     * @throws SimplySendHttpError If the API endpoint responds with a non-2xx status code.
     */
    send: async (payload: SendTransactionalEmailRequest): Promise<SendTransactionalEmailResponse> => {
      // Recipient combinations are workspace policy enforced by the dispatcher.
      const hasRecipients = (value?: string | string[]) => Array.isArray(value)
        ? value.some(recipient => recipient.trim().length > 0)
        : typeof value === 'string' && value.trim().length > 0;
      if (![payload.to, payload.cc, payload.bcc].some(hasRecipients)) {
        throw new SimplySendValidationError('At least one recipient (to, cc, or bcc) is required', 'to');
      }
      if (!payload.subject) {
        throw new SimplySendValidationError('Subject is required', 'subject');
      }
      if (!payload.from) {
        throw new SimplySendValidationError('Sender (from) is required', 'from');
      }
      if (!payload.html) {
        throw new SimplySendValidationError('HTML content (html) is required', 'html');
      }
      if (payload.tag !== undefined && !/^[A-Za-z0-9]{1,128}$/.test(payload.tag)) {
        throw new SimplySendValidationError('Tag must contain 1 to 128 alphanumeric characters only.', 'tag');
      }
      if (payload.attachments && payload.attachments.length > 10) {
        throw new SimplySendValidationError('An email can contain at most 10 attachments.', 'attachments');
      }

      const toValue = Array.isArray(payload.to) ? payload.to.join(', ') : payload.to;
      const ccValue = Array.isArray(payload.cc) ? payload.cc.join(', ') : payload.cc;
      const bccValue = Array.isArray(payload.bcc) ? payload.bcc.join(', ') : payload.bcc;

      const body = {
        ...(toValue && { to: toValue }),
        subject: payload.subject,
        html: payload.html,
        from: payload.from,
        ...(payload.tag !== undefined && { tag: payload.tag }),
        ...(ccValue && { cc: ccValue }),
        ...(bccValue && { bcc: bccValue }),
        ...(payload.replyTo && { replyTo: payload.replyTo }),
        ...(payload.text && { text: payload.text }),
        ...(payload.enableClickTracking !== undefined && { enableClickTracking: payload.enableClickTracking }),
        ...(payload.enableOpenTracking !== undefined && { enableOpenTracking: payload.enableOpenTracking }),
        ...(payload.headers && { headers: payload.headers }),
        ...(payload.templateVariables && { templateVariables: payload.templateVariables }),
      };

      const basicEmailLimitBytes = 2 * 1024 * 1024;
      const bodyAndMetadataBytes = Buffer.byteLength(JSON.stringify(body), 'utf8');
      if (bodyAndMetadataBytes > basicEmailLimitBytes) {
        throw new SimplySendValidationError('Email body and metadata must be 2 MiB or smaller.', 'html');
      }
      if (payload.attachments?.length && this.estimateFinalMimeBytes(payload) > basicEmailLimitBytes) {
        return this.sendStagedEmail(body, payload);
      }

      const attachments = payload.attachments?.map((att) => {
        let contentStr = '';
        if (Buffer.isBuffer(att.content)) {
          contentStr = att.content.toString('base64');
        } else if (typeof att.content === 'string') {
          contentStr = att.content;
        } else {
          throw new SimplySendValidationError(
            `Invalid attachment content for file '${att.name}'. Must be a string or a Buffer.`,
            'attachments'
          );
        }
        return {
          name: att.name,
          contentType: att.contentType,
          content: contentStr,
        };
      });

      const legacyBody = {
        ...body,
        ...(attachments && attachments.length > 0 && { attachments }),
      };

      return this.request<SendTransactionalEmailResponse>('send', {
        method: 'POST',
        body: legacyBody,
        ...(payload.idempotencyKey && {
          headers: { 'Idempotency-Key': payload.idempotencyKey }
        })
      });
    }
  };
}

// ============================================================================
// 2. SimplySendMarketingClient
// ============================================================================

/**
 * Client for sending marketing emails via the SimplySend Marketing API (mapi).
 * Marketing emails can optionally be associated with a subscription group ID to verify list-level consent.
 */
export class SimplySendMarketingClient {
  /**
   * The SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account).
   */
  private accountId: string;

  /**
   * The SimplySend API Key for marketing sending (mapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys).
   */
  private apiKey: string;

  /**
   * The base URL for the marketing API.
   */
  private marketingApiUrl = 'https://mapi.simplysend.email';

  /**
   * Default HTTP request timeout in milliseconds (30 seconds).
   */
  private timeout = 30000;

  /**
   * Creates an instance of SimplySendMarketingClient.
   * 
   * @param config The client configuration object.
   * @throws SimplySendValidationError If accountId or apiKey are missing.
   */
  constructor(config: SimplySendMarketingConfig) {
    if (!config.accountId) {
      throw new SimplySendValidationError('Account ID (accountId) is required', 'accountId');
    }
    if (!config.apiKey) {
      throw new SimplySendValidationError('API Key (apiKey) is required', 'apiKey');
    }
    this.accountId = config.accountId;
    this.apiKey = config.apiKey;
    this.marketingApiUrl = regionalApiUrl(config.region, 'mapi');
    if (config.baseUrl) {
      this.marketingApiUrl = config.baseUrl;
    }
  }

  /**
   * Helper request wrapper for making HTTP calls using native fetch.
   * Handles timeouts, standard headers, and response status mapping.
   * 
   * @template T The expected JSON response model.
   * @param path The API endpoint path.
   * @param options HTTP method, body payload, and query parameters.
   * @returns Resolves to the typed response.
   */
  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: any;
      query?: Record<string, string>;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const base = this.marketingApiUrl.endsWith('/') ? this.marketingApiUrl : `${this.marketingApiUrl}/`;
    const cleanedPath = path.startsWith('/') ? path.slice(1) : path;
    const url = new URL(cleanedPath, base);

    if (options.query) {
      Object.entries(options.query).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          url.searchParams.append(key, val);
        }
      });
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Api-Key': this.apiKey,
      'X-Id': this.accountId,
      ...options.headers,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url.toString(), {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        redirect: 'error',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      let responseData: any;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch {
        responseData = { error: responseText || 'Unknown response format' };
      }

      if (!response.ok) {
        throw new SimplySendHttpError(response.status, responseData);
      }

      return responseData as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new SimplySendError(`Request timed out after ${this.timeout}ms`);
      }
      if (error instanceof SimplySendError) {
        throw error;
      }
      throw new SimplySendError(`Network request failed: ${error.message}`);
    }
  }

  /**
   * Namespaced marketing email API operations.
   */
  public readonly email = {
    /**
     * Sends a marketing email.
     * 
     * @param payload Marketing email request fields.
     * @returns A promise resolving to the send transaction details.
     * @throws SimplySendValidationError If local validation checks fail (e.g. missing recipient, subject).
     * @throws SimplySendHttpError If the API endpoint responds with a non-2xx status code.
     */
    send: async (payload: SendMarketingEmailRequest): Promise<SendMarketingEmailResponse> => {
      if (!payload.to || (Array.isArray(payload.to) && payload.to.length === 0)) {
        throw new SimplySendValidationError('Recipient (to) is required', 'to');
      }
      if (!payload.subject) {
        throw new SimplySendValidationError('Subject is required', 'subject');
      }
      if (!payload.from) {
        throw new SimplySendValidationError('Sender (from) is required', 'from');
      }
      if (!payload.html) {
        throw new SimplySendValidationError('HTML content (html) is required', 'html');
      }
      if (payload.tag !== undefined && !/^[A-Za-z0-9]{1,128}$/.test(payload.tag)) {
        throw new SimplySendValidationError('Tag must contain 1 to 128 alphanumeric characters only.', 'tag');
      }

      const toValue = Array.isArray(payload.to) ? payload.to.join(', ') : payload.to;

      const body = {
        to: toValue,
        subject: payload.subject,
        html: payload.html,
        from: payload.from,
        ...(payload.tag !== undefined && { tag: payload.tag }),
        ...(payload.subscriptionGroupId && { subscriptionGroupId: payload.subscriptionGroupId }),
        ...(payload.campaignId && { campaignId: payload.campaignId }),
        ...(payload.text && { text: payload.text }),
        ...(payload.enableClickTracking !== undefined && { enableClickTracking: payload.enableClickTracking }),
        ...(payload.enableOpenTracking !== undefined && { enableOpenTracking: payload.enableOpenTracking }),
        ...(payload.headers && { headers: payload.headers }),
        ...(payload.templateVariables && { templateVariables: payload.templateVariables }),
      };

      return this.request<SendMarketingEmailResponse>('send', {
        method: 'POST',
        body,
        ...(payload.idempotencyKey && {
          headers: { 'Idempotency-Key': payload.idempotencyKey }
        })
      });
    }
  };
}

// ============================================================================
// 3. SimplySendWebSetupClient
// ============================================================================

/**
 * Client for managing account resources such as domains, groups, templates, subscribers, and webhooks.
 * Connects to the SimplySend Web Setup API (wapi).
 */
export class SimplySendWebSetupClient {
  /**
   * The SimplySend Account ID, found on the Account page of the SimplySend website (https://app.simplysend.email/account).
   */
  private accountId: string;

  /**
   * The resolved Web Setup API Key (wapi), found on the API Keys page of the SimplySend website (https://app.simplysend.email/api-keys).
   */
  private wapiKey: string;

  /**
   * The base URL for the Web Setup API.
   */
  private webSetupApiUrl = 'https://wapi.simplysend.email/web-setup/';

  /**
   * Default HTTP request timeout in milliseconds (30 seconds).
   */
  private timeout = 30000;

  /**
   * Creates an instance of SimplySendWebSetupClient.
   * 
   * @param config The client configuration object. Requires accountId and apiKey.
   * @throws SimplySendValidationError If accountId or apiKey configuration is missing.
   */
  constructor(config: SimplySendWebSetupConfig) {
    if (!config.accountId) {
      throw new SimplySendValidationError('Account ID (accountId) is required', 'accountId');
    }
    if (!config.apiKey) {
      throw new SimplySendValidationError('API Key (apiKey) is required', 'apiKey');
    }
    this.accountId = config.accountId;
    this.wapiKey = config.apiKey;
    this.webSetupApiUrl = regionalApiUrl(config.region, 'wapi');
    if (config.baseUrl) {
      this.webSetupApiUrl = config.baseUrl.endsWith('/') ? config.baseUrl : `${config.baseUrl}/`;
    }
  }

  /**
   * Helper request wrapper for making HTTP calls using native fetch.
   * Handles timeouts, standard headers, and response status mapping.
   * 
   * @template T The expected JSON response model.
   * @param path The API endpoint path.
   * @param options HTTP method, body payload, and query parameters.
   * @returns Resolves to the typed response.
   */
  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: any;
      query?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const base = this.webSetupApiUrl;
    const cleanedPath = path.startsWith('/') ? path.slice(1) : path;
    const url = new URL(cleanedPath, base);

    if (options.query) {
      Object.entries(options.query).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          url.searchParams.append(key, val);
        }
      });
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Api-Key': this.wapiKey,
      'X-Id': this.accountId,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url.toString(), {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        redirect: 'error',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      let responseData: any;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch {
        responseData = { error: responseText || 'Unknown response format' };
      }

      if (!response.ok) {
        throw new SimplySendHttpError(response.status, responseData);
      }

      return responseData as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new SimplySendError(`Request timed out after ${this.timeout}ms`);
      }
      if (error instanceof SimplySendError) {
        throw error;
      }
      throw new SimplySendError(`Network request failed: ${error.message}`);
    }
  }

  // -------------------------------------------------------------
  // Namespace: domains
  // -------------------------------------------------------------
  /**
   * Namespace container for managing sending domains.
   */
  public readonly domains = {
    /**
     * Retrieves the list of domains associated with your account.
     * @returns A promise resolving to an array of Domain objects.
     */
    list: async (): Promise<Domain[]> => {
      return this.request<Domain[]>('domains');
    },

    /**
     * Gets verification details for a single domain.
     * @param domainId The unique identifier of the domain.
     * @returns A promise resolving to the Domain configuration.
     */
    get: async (domainId: string): Promise<Domain> => {
      return this.request<Domain>(`domains/${resourceIdSegment(domainId, 'domainId')}`);
    },

    /**
     * Registers a new sending domain under your account.
     * @param domain Domain parameters including name and useCaseId.
     * @returns A promise resolving to the newly created Domain object (containing its DNS verification records).
     */
    create: async (domain: Domain): Promise<Domain> => {
      return this.request<Domain>('domains', {
        method: 'POST',
        body: domain,
      });
    },

    /**
     * Removes a sending domain from your account.
     * @param domainId The unique identifier of the domain to delete.
     * @returns A success message confirmation.
     */
    delete: async (domainId: string): Promise<{ message: string }> => {
      return this.request<{ message: string }>(`domains/${resourceIdSegment(domainId, 'domainId')}`, {
        method: 'DELETE',
      });
    },

    /**
     * Retrieves the specific DNS verification records required to verify ownership of a domain.
     * @param domainId The unique identifier of the domain.
     * @returns A list of DNS records (DKIM, SPF, tracking, etc.).
     */
    getDnsRecords: async (domainId: string): Promise<DnsRecord[]> => {
      return this.request<DnsRecord[]>(`domains/${resourceIdSegment(domainId, 'domainId')}/dns-records`);
    },

    /**
     * Triggers the SimplySend verification system to check DNS records for validation.
     * @param domainId The unique identifier of the domain.
     * @returns Verification success state and message.
     */
    verify: async (domainId: string): Promise<{ success: boolean; message: string }> => {
      return this.request<{ success: boolean; message: string }>(`domains/${resourceIdSegment(domainId, 'domainId')}/verify`, {
        method: 'POST',
      });
    },

    /** Lists the available domain setup use cases. */
    getUseCases: async (): Promise<{ success: boolean; data: { useCases: UseCase[]; message: string } }> => {
      return this.request<{ success: boolean; data: { useCases: UseCase[]; message: string } }>('use-cases');
    },

    /** Enables or disables custom-domain click tracking. */
    configureClickTracking: async (domainId: string, enabled: boolean): Promise<DomainFeatureConfigurationResponse> => {
      return this.request<DomainFeatureConfigurationResponse>(`domains/${resourceIdSegment(domainId, 'domainId')}/features/click-tracking`, {
        method: 'PATCH',
        body: { enabled },
      });
    },

    /** Checks the click-tracking DNS record and updates its verification state. */
    verifyClickTracking: async (domainId: string): Promise<DomainFeatureVerificationResponse> => {
      return this.request<DomainFeatureVerificationResponse>(`domains/${resourceIdSegment(domainId, 'domainId')}/features/click-tracking/verify`, {
        method: 'POST',
      });
    },

    /** Enables or disables inbound email for a domain. */
    configureInboundEmail: async (
      domainId: string,
      options: { enabled: boolean; inboxSubdomain?: string },
    ): Promise<DomainFeatureConfigurationResponse> => {
      return this.request<DomainFeatureConfigurationResponse>(`domains/${resourceIdSegment(domainId, 'domainId')}/features/inbound-email`, {
        method: 'PATCH',
        body: options,
      });
    },

    /** Checks the inbound-email MX record and updates its verification state. */
    verifyInboundEmail: async (domainId: string): Promise<DomainFeatureVerificationResponse> => {
      return this.request<DomainFeatureVerificationResponse>(`domains/${resourceIdSegment(domainId, 'domainId')}/features/inbound-email/verify`, {
        method: 'POST',
      });
    },

    /**
     * Assigns a verified sending domain to a specific domain routing group.
     * @param domainId The unique identifier of the domain.
     * @param groupId The unique identifier of the target group.
     * @returns Operation success indicator.
     */
    assignGroup: async (domainId: string, groupId: string): Promise<{ success: boolean }> => {
      return this.request<{ success: boolean }>(`domains/${resourceIdSegment(domainId, 'domainId')}/assign-group`, {
        method: 'PUT',
        body: { groupId },
      });
    },
  };

  // -------------------------------------------------------------
  // Namespace: domainGroups
  // -------------------------------------------------------------
  /**
   * Namespace container for managing domain groups.
   */
  public readonly domainGroups = {
    /**
     * Lists all domain groups.
     * @returns A promise resolving to an array of DomainGroup objects.
     */
    list: async (): Promise<DomainGroup[]> => {
      return this.request<DomainGroup[]>('domain-groups');
    },

    /**
     * Gets a single domain group details.
     * @param groupId Unique group ID.
     * @returns The DomainGroup object.
     */
    get: async (groupId: string): Promise<DomainGroup> => {
      return this.request<DomainGroup>(`domain-groups/${resourceIdSegment(groupId, 'groupId')}`);
    },

    /**
     * Lists domain groups belonging to a specific owner.
     * @param ownerId The owner identifier.
     * @returns An array of domain groups.
     */
    getByOwner: async (ownerId: string): Promise<DomainGroup[]> => {
      return this.request<DomainGroup[]>(`domain-groups/owner/${resourceIdSegment(ownerId, 'ownerId')}`);
    },

    /**
     * Creates a new domain group.
     * @param group The domain group parameters.
     * @returns The created DomainGroup object.
     */
    create: async (group: DomainGroup): Promise<DomainGroup> => {
      return this.request<DomainGroup>('domain-groups', {
        method: 'POST',
        body: group,
      });
    },

    /**
     * Updates domain group metadata.
     * @param groupId Unique group ID.
     * @param group The updated properties.
     * @returns The updated DomainGroup.
     */
    update: async (groupId: string, group: DomainGroup): Promise<DomainGroup> => {
      return this.request<DomainGroup>(`domain-groups/${resourceIdSegment(groupId, 'groupId')}`, {
        method: 'PATCH',
        body: group,
      });
    },

    /**
     * Deletes a domain group.
     * @param groupId Unique group ID.
     * @returns Success message confirmation.
     */
    delete: async (groupId: string): Promise<{ message: string }> => {
      return this.request<{ message: string }>(`domain-groups/${resourceIdSegment(groupId, 'groupId')}`, {
        method: 'DELETE',
      });
    },
  };

  // -------------------------------------------------------------
  // Namespace: contacts
  // -------------------------------------------------------------
  /**
   * Namespace container for managing contacts, subscription groups, and subscriber lists.
   */
  public readonly contacts = {
    // === Global Contacts Directory ===
    /**
     * Retrieves the list of contacts globally in the Contacts Directory.
     * @param query Optional filtering and pagination params.
     * @returns A promise resolving to ListContactsResponse.
     */
    listContacts: async (query?: {
      limit?: number;
      search?: string;
      status?: string;
      cursor?: string;
    }): Promise<ListContactsResponse> => {
      const queryParams: Record<string, string> = {};
      if (query) {
        if (query.limit !== undefined) queryParams.limit = String(query.limit);
        if (query.search !== undefined) queryParams.search = query.search;
        if (query.status !== undefined) queryParams.status = query.status;
        if (query.cursor !== undefined) queryParams.cursor = query.cursor;
      }
      return this.request<ListContactsResponse>('contacts', { query: queryParams });
    },

    /**
     * Retrieves details for a specific contact from the directory, including list memberships.
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @returns A promise resolving to GetContactResponse.
     */
    getContact: async (contactIdentifier: string): Promise<GetContactResponse> => {
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<GetContactResponse>(`contacts/${encodeURIComponent(contactIdentifier)}`);
    },

    /**
     * Creates a new contact profile in the directory.
     * @param contact Profile data including email or phone.
     * @returns A promise resolving to UpsertContactResponse.
     */
    createContact: async (contact: Partial<Contact>): Promise<UpsertContactResponse> => {
      if (!contact.email && !contact.phone) {
        throw new SimplySendValidationError('Either email or phone is required to create a contact', 'email');
      }
      return this.request<UpsertContactResponse>('contacts', {
        method: 'POST',
        body: contact,
      });
    },

    /**
     * Updates an existing global contact profile.
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @param contact Profile data to set.
     * @returns A promise resolving to UpsertContactResponse.
     */
    updateContact: async (contactIdentifier: string, contact: Partial<Contact>): Promise<UpsertContactResponse> => {
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<UpsertContactResponse>(`contacts/${encodeURIComponent(contactIdentifier)}`, {
        method: 'PATCH',
        body: contact,
      });
    },

    /**
     * Deletes a contact profile globally from the Contacts Directory (retaining unsubscribe compliance logs).
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @returns A promise resolving to DeleteContactResponse.
     */
    deleteContact: async (contactIdentifier: string): Promise<DeleteContactResponse> => {
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<DeleteContactResponse>(`contacts/${encodeURIComponent(contactIdentifier)}`, {
        method: 'DELETE',
      });
    },

    // === Subscription Groups ===
    /**
     * Lists all subscription groups.
     * @returns A promise resolving to ListSubscriptionGroupsResponse.
     */
    listSubscriberGroups: async (query?: { limit?: number; cursor?: string }): Promise<ListSubscriptionGroupsResponse> => {
      const queryParams: Record<string, string> = {};
      if (query?.limit !== undefined) queryParams.limit = String(query.limit);
      if (query?.cursor !== undefined) queryParams.cursor = query.cursor;
      return this.request<ListSubscriptionGroupsResponse>('contacts/subscription-groups', { query: queryParams });
    },

    /**
     * Gets details for a single subscription group.
     * @param subscriptionGroupId The group identifier (subscriptionGroupId).
     * @returns A promise resolving to GetSubscriptionGroupResponse.
     */
    getSubscriberGroup: async (subscriptionGroupId: string): Promise<GetSubscriptionGroupResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      return this.request<GetSubscriptionGroupResponse>(`contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}`);
    },

    /**
     * Creates a new subscription group.
     * @param group Group parameters.
     * @returns A promise resolving to CreateSubscriptionGroupResponse.
     */
    createSubscriberGroup: async (group: SubscriptionGroup): Promise<CreateSubscriptionGroupResponse> => {
      if (!group.name) {
        throw new SimplySendValidationError('Group name is required', 'name');
      }
      return this.request<CreateSubscriptionGroupResponse>('contacts/subscription-groups', {
        method: 'POST',
        body: group,
      });
    },

    /**
     * Updates properties on an existing subscription group.
     * @param subscriptionGroupId The group identifier (subscriptionGroupId).
     * @param group Updated parameters.
     * @returns A promise resolving to UpdateSubscriptionGroupResponse.
     */
    updateSubscriberGroup: async (subscriptionGroupId: string, group: Partial<SubscriptionGroup>): Promise<UpdateSubscriptionGroupResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      return this.request<UpdateSubscriptionGroupResponse>(`contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}`, {
        method: 'PATCH',
        body: group,
      });
    },

    /**
     * Removes a subscription group.
     * @param subscriptionGroupId The group identifier (subscriptionGroupId) to delete.
     * @returns A promise resolving to DeleteSubscriptionGroupResponse.
     */
    deleteSubscriberGroup: async (subscriptionGroupId: string): Promise<DeleteSubscriptionGroupResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      return this.request<DeleteSubscriptionGroupResponse>(`contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}`, {
        method: 'DELETE',
      });
    },

    // === Group Subscribers (Memberships) ===
    /**
     * Lists subscribers within a specific subscription group.
     * @param subscriptionGroupId The target subscription group ID.
     * @param query Optional filtering and pagination parameters.
     * @returns A promise resolving to ListSubscribersResponse.
     */
    listSubscribers: async (
      subscriptionGroupId: string,
      query?: {
        limit?: number;
        search?: string;
        isActive?: boolean | string;
        cursor?: string;
      }
    ): Promise<ListSubscribersResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      const queryParams: Record<string, string> = {};
      if (query) {
        if (query.limit !== undefined) queryParams.limit = String(query.limit);
        if (query.search !== undefined) queryParams.search = query.search;
        if (query.isActive !== undefined) queryParams.isActive = String(query.isActive);
        if (query.cursor !== undefined) queryParams.cursor = query.cursor;
      }
      return this.request<ListSubscribersResponse>(`contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}/subscriptions`, {
        query: queryParams,
      });
    },

    /**
     * Subscribes a contact to a subscription group. Fails if the contact does not exist globally.
     * @param subscriptionGroupId The target subscription group ID.
     * @param subscriber Subscriber request data containing email, phone, or contactIdentifier (one of these must be provided).
     * @returns A promise resolving to AddSubscriberResponse.
     */
    addSubscriber: async (subscriptionGroupId: string, subscriber: SubscriberRequest): Promise<AddSubscriberResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      if (!subscriber.email && !subscriber.contactIdentifier && !subscriber.phone) {
        throw new SimplySendValidationError('Subscriber identifier (email, phone, or contactIdentifier) is required', 'subscriber');
      }
      return this.request<AddSubscriberResponse>(`contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}/subscriptions`, {
        method: 'POST',
        body: subscriber,
      });
    },

    /**
     * Retrieves subscription membership details for a specific subscriber in a group.
     * @param subscriptionGroupId The subscription group ID.
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @returns A promise resolving to SubscriberResponse.
     */
    getSubscriber: async (subscriptionGroupId: string, contactIdentifier: string): Promise<SubscriberResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<SubscriberResponse>(
        `contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}/subscriptions/${encodeURIComponent(contactIdentifier)}`
      );
    },

    /**
     * Updates membership fields (e.g. toggling active status) for a subscriber.
     * @param subscriptionGroupId The subscription group ID.
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @param subscriber Partial subscriber fields to update.
     * @returns A promise resolving to AddSubscriberResponse.
     */
    updateSubscriber: async (
      subscriptionGroupId: string,
      contactIdentifier: string,
      subscriber: Partial<SubscriberRequest>
    ): Promise<AddSubscriberResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<AddSubscriberResponse>(
        `contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}/subscriptions/${encodeURIComponent(contactIdentifier)}`,
        {
          method: 'PATCH',
          body: subscriber,
        }
      );
    },

    /**
     * Unsubscribes/removes a contact from a subscription group.
     * @param subscriptionGroupId The subscription group ID.
     * @param contactIdentifier The secure contact identifier (e.g. 'email_md5' or 'phone_md5').
     * @returns A promise resolving to DeleteSubscriberResponse.
     */
    deleteSubscriber: async (subscriptionGroupId: string, contactIdentifier: string): Promise<DeleteSubscriberResponse> => {
      if (!subscriptionGroupId) {
        throw new SimplySendValidationError('Subscription Group ID (subscriptionGroupId) is required', 'subscriptionGroupId');
      }
      if (!contactIdentifier) {
        throw new SimplySendValidationError('Contact identifier is required', 'contactIdentifier');
      }
      if (!contactIdentifier.startsWith('email_') && !contactIdentifier.startsWith('phone_')) {
        throw new SimplySendValidationError('Contact identifier must be a secure hashed value (e.g. \'email_md5\' or \'phone_md5\')', 'contactIdentifier');
      }
      return this.request<DeleteSubscriberResponse>(
        `contacts/subscription-groups/${resourceIdSegment(subscriptionGroupId, 'subscriptionGroupId')}/subscriptions/${encodeURIComponent(contactIdentifier)}`,
        {
          method: 'DELETE',
        }
      );
    },
  };

  // -------------------------------------------------------------
  // Namespace: templates
  // -------------------------------------------------------------
  /**
   * Namespace container for managing template layouts.
   */
  public readonly templates = {
    /**
     * Lists all custom email templates saved under your account.
     * @returns A paginated response containing EmailTemplate objects.
     */
    list: async (query?: { type?: EmailTemplate['type']; limit?: number; cursor?: string }): Promise<ListEmailTemplatesResponse> => {
      const queryParams: Record<string, string> = {};
      if (query?.type) queryParams.type = query.type;
      if (query?.limit !== undefined) queryParams.limit = String(query.limit);
      if (query?.cursor) queryParams.cursor = query.cursor;
      return this.request<ListEmailTemplatesResponse>('templates', {
        ...(Object.keys(queryParams).length > 0 && { query: queryParams }),
      });
    },

    /**
     * Retrieves details for a specific email template.
     * @param templateId The unique template identifier.
     * @returns The EmailTemplate configuration.
     */
    get: async (templateId: string): Promise<EmailTemplate> => {
      return this.request<EmailTemplate>(`templates/${resourceIdSegment(templateId, 'templateId')}`);
    },

    /**
     * Saves a new email template layout.
     * @param template Template fields including layout structure and type definition.
     * @returns The created EmailTemplate object.
     */
    create: async (template: EmailTemplate): Promise<EmailTemplate> => {
      return this.request<EmailTemplate>('templates', {
        method: 'POST',
        body: template,
      });
    },

    /**
     * Modifies an existing email template layout.
     * @param templateId The unique template identifier.
     * @param template Updated template parameters.
     * @returns The updated EmailTemplate object.
     */
    update: async (templateId: string, template: EmailTemplate): Promise<EmailTemplate> => {
      return this.request<EmailTemplate>(`templates/${resourceIdSegment(templateId, 'templateId')}`, {
        method: 'PATCH',
        body: template,
      });
    },

    /**
     * Deletes a template.
     * @param templateId The unique template identifier to delete.
     * @returns Success message confirmation.
     */
    delete: async (templateId: string): Promise<{ message: string }> => {
      return this.request<{ message: string }>(`templates/${resourceIdSegment(templateId, 'templateId')}`, {
        method: 'DELETE',
      });
    },
  };

  // -------------------------------------------------------------
  // Namespace: webhooks
  // -------------------------------------------------------------
  /**
   * Namespace container for configuring notification webhooks to receive real-time email delivery events.
   */
  public readonly webhooks = {
    /**
     * Lists all webhooks.
     * @returns An array of Webhook configurations.
     */
    list: async (): Promise<Webhook[]> => {
      return this.request<Webhook[]>('webhooks');
    },

    /**
     * Gets a single webhook subscription.
     * @param webhookId The webhook identifier.
     * @returns The Webhook configuration.
     */
    get: async (webhookId: string): Promise<Webhook> => {
      return this.request<Webhook>(`webhooks/${resourceIdSegment(webhookId, 'webhookId')}`);
    },

    /**
     * Creates a new webhook endpoint to subscribe to real-time events.
     * @param webhook Parameters including target URL and array of events to monitor (e.g. delivery, bounces).
     * @returns The registered Webhook configuration.
     */
    create: async (webhook: Webhook): Promise<Webhook> => {
      return this.request<Webhook>('webhooks', {
        method: 'POST',
        body: webhook,
      });
    },

    /**
     * Updates event scopes or URL endpoint for a webhook.
     * @param webhookId The webhook identifier.
     * @param webhook Updated parameters.
     * @returns The updated Webhook configuration.
     */
    update: async (webhookId: string, webhook: Webhook): Promise<Webhook> => {
      return this.request<Webhook>(`webhooks/${resourceIdSegment(webhookId, 'webhookId')}`, {
        method: 'PATCH',
        body: webhook,
      });
    },

    /**
     * Removes a webhook registration.
     * @param webhookId Unique webhook identifier to delete.
     * @returns Success message confirmation.
     */
    delete: async (webhookId: string): Promise<{ message: string }> => {
      return this.request<{ message: string }>(`webhooks/${resourceIdSegment(webhookId, 'webhookId')}`, {
        method: 'DELETE',
      });
    },
  };

  // -------------------------------------------------------------
  // Namespace: complianceTemplates
  // -------------------------------------------------------------
  /**
   * Namespace container for managing legal compliance templates (unsubscribe, report abuse, company address).
   */
  public readonly complianceTemplates = {
    /**
     * Lists all compliance templates saved under your account.
     * @param queryInput Optional filters and pagination parameters.
     * @returns A response containing the array of compliance templates.
     */
    list: async (queryInput?: { type?: string; domain?: string; limit?: number; cursor?: string }): Promise<ListComplianceTemplatesResponse> => {
      const query: Record<string, string> = {};
      if (queryInput?.type) query.type = queryInput.type;
      if (queryInput?.domain) query.domain = queryInput.domain;
      if (queryInput?.limit !== undefined) query.limit = String(queryInput.limit);
      if (queryInput?.cursor) query.cursor = queryInput.cursor;
      return this.request<ListComplianceTemplatesResponse>('compliance-templates', {
        ...(Object.keys(query).length > 0 && { query }),
      });
    },

    /**
     * Retrieves details for a specific compliance template.
     * @param templateId The unique compliance template identifier.
     * @returns A response containing the compliance template.
     */
    get: async (templateId: string): Promise<ComplianceTemplateResponse> => {
      return this.request<ComplianceTemplateResponse>(`compliance-templates/${resourceIdSegment(templateId, 'templateId')}`);
    },

    /**
     * Creates a new compliance template.
     * @param template Compliance template fields including name, type, and htmlContent.
     * @returns A response containing the created compliance template.
     */
    create: async (template: ComplianceTemplate): Promise<ComplianceTemplateResponse> => {
      return this.request<ComplianceTemplateResponse>('compliance-templates', {
        method: 'POST',
        body: template,
      });
    },

    /**
     * Updates an existing compliance template.
     * @param templateId The unique compliance template identifier.
     * @param template Updated compliance template parameters.
     * @returns A response containing the updated compliance template.
     */
    update: async (templateId: string, template: ComplianceTemplate): Promise<ComplianceTemplateResponse> => {
      return this.request<ComplianceTemplateResponse>(`compliance-templates/${resourceIdSegment(templateId, 'templateId')}`, {
        method: 'PATCH',
        body: template,
      });
    },

    /**
     * Deletes a compliance template.
     * @param templateId Unique compliance template identifier to delete.
     * @returns A response containing the success message.
     */
    delete: async (templateId: string): Promise<DeleteComplianceTemplateResponse> => {
      return this.request<DeleteComplianceTemplateResponse>(`compliance-templates/${resourceIdSegment(templateId, 'templateId')}`, {
        method: 'DELETE',
      });
    },
  };

  /**
   * Read-only deliverability investigation operations. Recipient email values
   * are sent only in the investigate POST body, never in a URL or query string.
   */
  public readonly deliverability = {
    /** Get aggregate delivery event counts for a bounded time window. */
    getSummary: async (query: DeliverabilitySummaryQuery = {}): Promise<DeliverabilitySummaryResponse> => {
      const queryParams: Record<string, string> = {};
      if (query.accountType) queryParams.accountType = query.accountType;
      if (query.from) queryParams.from = query.from;
      if (query.to) queryParams.to = query.to;
      if (query.statuses?.length) queryParams.statuses = query.statuses.join(',');
      return this.request<DeliverabilitySummaryResponse>('deliverability/summary', { query: queryParams });
    },

    /** List bounce, complaint, unsubscribe, or other affected recipients. */
    listAffectedRecipients: async (query: AffectedRecipientsQuery = {}): Promise<AffectedRecipientsResponse> => {
      const queryParams: Record<string, string> = {};
      if (query.accountType) queryParams.accountType = query.accountType;
      if (query.status) queryParams.status = query.status;
      if (query.from) queryParams.from = query.from;
      if (query.to) queryParams.to = query.to;
      if (query.limit !== undefined) queryParams.limit = String(query.limit);
      if (query.cursor) queryParams.cursor = query.cursor;
      return this.request<AffectedRecipientsResponse>('deliverability/recipients', { query: queryParams });
    },

    /** Investigate one recipient's current suppression and 30-day delivery history. */
    investigateRecipient: async (request: InvestigateRecipientRequest): Promise<InvestigateRecipientResponse> => {
      if (!request?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email)) {
        throw new SimplySendValidationError('A valid recipient email is required', 'email');
      }
      return this.request<InvestigateRecipientResponse>('deliverability/recipients/investigate', {
        method: 'POST',
        body: request,
      });
    },
  };

  /**
   * Lists available domain setup use-cases.
   * @returns An array of UseCase options.
   */
  public async getUseCases(): Promise<UseCase[]> {
    const response = await this.domains.getUseCases();
    return response.data.useCases;
  }

  /**
   * Checks the health and connection status of the Setup API.
   * @returns Status object containing the API status string.
   * @internal
   */
  public async getHealth(): Promise<{ status: string }> {
    return this.request<{ status: string }>('health');
  }
}

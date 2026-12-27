import { test, mock } from 'node:test';
import assert from 'node:assert';
import {
  SimplySendTransactionalClient,
  SimplySendMarketingClient,
  SimplySendWebSetupClient,
} from '../src/client';
import { SimplySendValidationError, SimplySendHttpError } from '../src/errors';

// ============================================================================
// 1. SimplySendTransactionalClient Tests
// ============================================================================
test('SimplySendTransactionalClient', async (t) => {
  await t.test('should throw error if accountId is missing', () => {
    assert.throws(
      () => new SimplySendTransactionalClient({ accountId: '', apiKey: 'key_123' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'accountId'
    );
  });

  await t.test('should throw error if apiKey is missing', () => {
    assert.throws(
      () => new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: '' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'apiKey'
    );
  });

  await t.test('should validate send payload inputs', async () => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    
    await assert.rejects(
      () => client.email.send({ to: '', subject: 'test', html: 'test', from: 'sender@test.com' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'to'
    );

    await assert.rejects(
      () => client.email.send({ to: 'to@test.com', subject: '', html: 'test', from: 'sender@test.com' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'subject'
    );
  });

  await t.test('should abort a transactional API request after 30 seconds', async (t) => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const fetchMock = t.mock.method(globalThis, 'fetch', (_url: RequestInfo | URL, options?: RequestInit) => {
      const signal = options?.signal;
      assert.ok(signal);
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    });

    const request = client.email.send({ to: 'to@test.com', subject: 'test', html: 'test', from: 'sender@test.com' });
    const rejection = assert.rejects(request, { name: 'SimplySendError', message: 'Request timed out after 30000ms' });
    t.mock.timers.tick(29_999);
    assert.strictEqual(fetchMock.mock.calls[0].arguments[1]?.signal?.aborted, false);
    t.mock.timers.tick(1);
    await rejection;
  });

  await t.test('should reject more than 10 attachments before sending', async () => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    await assert.rejects(
      () => client.email.send({
        to: 'to@test.com', subject: 'test', html: 'test', from: 'sender@test.com',
        attachments: Array.from({ length: 11 }, (_, index) => ({
          name: `file-${index}.txt`, contentType: 'text/plain', content: Buffer.from('x'),
        })),
      }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'attachments'
    );
  });

  await t.test('should reject body and metadata above 2 MiB before any request', async () => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    const fetchMock = mock.fn(async () => new Response('{}', { status: 200 }));
    global.fetch = fetchMock as any;
    try {
      await assert.rejects(
        () => client.email.send({
          to: 'to@test.com', from: 'sender@test.com', subject: 'test',
          html: 'x'.repeat(2 * 1024 * 1024 + 1),
        }),
        (err: any) => err instanceof SimplySendValidationError && err.field === 'html'
      );
      assert.strictEqual(fetchMock.mock.callCount(), 0);
    } finally {
      mock.restoreAll();
    }
  });

  await t.test('should send a body-only message directly when its MIME estimate exceeds 2 MiB', async () => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    const fetchMock = mock.fn(async (url: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      return new Response(JSON.stringify({ success: true, data: { status: 'sent' } }), { status: 201 });
    });
    global.fetch = fetchMock as any;
    try {
      await client.email.send({
        to: 'to@test.com', from: 'sender@test.com', subject: 'test',
        html: 'x'.repeat(2_040_000),
      });
      assert.strictEqual(fetchMock.mock.callCount(), 1);
    } finally {
      mock.restoreAll();
    }
  });

  await t.test('should send only file details to attachment authorization', async () => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(options.redirect, 'error');
      if (String(url).endsWith('/attachments')) {
        const body = JSON.parse(options.body);
        assert.ok(options.signal instanceof AbortSignal);
        assert.deepStrictEqual(Object.keys(body), ['attachments']);
        assert.strictEqual(body.attachments.length, 1);
        return new Response(JSON.stringify({ data: {
          attachmentSubmissionId: 'sub_1',
          attachmentUploads: [{ attachmentId: 'att_0', uploadUrl: 'https://upload.test/file', requiredHeaders: {} }],
        } }), { status: 200 });
      }
      if (String(url) === 'https://upload.test/file') return new Response('', { status: 200 });
      const body = JSON.parse(options.body);
      assert.strictEqual(body.to, 'to@test.com');
      assert.strictEqual(body.attachmentSubmissionId, 'sub_1');
      assert.ok(options.signal instanceof AbortSignal);
      return new Response(JSON.stringify({ success: true, data: { status: 'sent' } }), { status: 200 });
    });
    global.fetch = fetchMock as any;
    try {
      await client.email.send({
        to: 'to@test.com', from: 'sender@test.com', subject: 'test', html: 'Hello',
        attachments: [{ name: 'file.pdf', contentType: 'application/pdf', content: Buffer.alloc(2 * 1024 * 1024) }],
      });
      assert.strictEqual(fetchMock.mock.callCount(), 3);
    } finally {
      mock.restoreAll();
    }
  });

  await t.test('rejects insecure attachment upload URLs without including them in the error', async (t) => {
    const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'key_123' });
    const uploadUrls = ['http://upload.test/file', 'https://user:password@upload.test/file'];
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ data: {
      attachmentSubmissionId: 'sub_1',
      attachmentUploads: [{ uploadUrl: uploadUrls.shift(), requiredHeaders: {} }],
    } }), { status: 200 }));
    const payload = {
      to: 'to@test.com', from: 'sender@test.com', subject: 'test', html: 'Hello',
      attachments: [{ name: 'file.pdf', contentType: 'application/pdf', content: Buffer.alloc(2 * 1024 * 1024) }],
    };

    for (let attempt = 0; attempt < 2; attempt++) {
      await assert.rejects(() => client.email.send(payload), {
        name: 'SimplySendError',
        message: 'Attachment authorization returned an invalid upload URL',
      });
    }
    assert.strictEqual(fetchMock.mock.callCount(), 2);
    assert.ok(fetchMock.mock.calls.every(call => String(call.arguments[0]).endsWith('/attachments')));
  });

  await t.test('should send transactional email with headers and encode Buffer attachments to base64', async () => {
    const client = new SimplySendTransactionalClient({
      accountId: 'acc_123',
      apiKey: 'tapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(options.headers['X-Api-Key'], 'tapi_key_abc');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');

      const body = JSON.parse(options.body);
      assert.strictEqual(body.to, 'recipient@example.com');
      assert.strictEqual(body.subject, 'Test subject');
      assert.strictEqual(body.attachments[0].name, 'doc.txt');
      assert.strictEqual(body.attachments[0].contentType, 'text/plain');
      // Buffer of 'hello' base64 encoded is 'aGVsbG8='
      assert.strictEqual(body.attachments[0].content, 'aGVsbG8=');

      return new Response(JSON.stringify({ success: true, data: { messageId: 'msg_999', from: 'sender@domain.com', totalRecipients: 1, recipients: [{ email: 'recipient@example.com', status: 'sent', role: 'to', messageId: 'msg_999' }], status: 'sent' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      to: 'recipient@example.com',
      from: 'sender@domain.com',
      subject: 'Test subject',
      html: '<h1>Hello</h1>',
      attachments: [
        {
          name: 'doc.txt',
          contentType: 'text/plain',
          content: Buffer.from('hello'),
        },
      ],
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data?.recipients[0]?.messageId, 'msg_999');
    mock.restoreAll();
  });

  await t.test('should send transactional email and include Idempotency-Key header', async () => {
    const client = new SimplySendTransactionalClient({
      accountId: 'acc_123',
      apiKey: 'tapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(options.headers['X-Api-Key'], 'tapi_key_abc');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');
      assert.strictEqual(options.headers['Idempotency-Key'], 'test-idempotency-uuid-tx');

      return new Response(JSON.stringify({ success: true, data: { messageId: 'msg_999', from: 'sender@domain.com', totalRecipients: 1, recipients: [{ email: 'recipient@example.com', status: 'sent', role: 'to', messageId: 'msg_999' }], status: 'sent' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      to: 'recipient@example.com',
      from: 'sender@domain.com',
      subject: 'Test subject',
      html: '<h1>Hello</h1>',
      idempotencyKey: 'test-idempotency-uuid-tx',
    });

    assert.strictEqual(res.success, true);
    mock.restoreAll();
  });

  await t.test('should expose the sandbox simulation acknowledgement', async () => {
    const client = new SimplySendTransactionalClient({
      accountId: 'sandbox_workspace_123',
      apiKey: 'sandbox_tapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      assert.strictEqual(options.headers['X-Id'], 'sandbox_workspace_123');
      assert.strictEqual(options.headers['X-Api-Key'], 'sandbox_tapi_key_abc');

      return new Response(JSON.stringify({
        success: true,
        data: {
          message: 'Sandbox email simulated successfully',
          from: 'Acme Test <hello@example.test>',
          totalRecipients: 1,
          status: 'simulated',
          simulated: true,
          environment: 'sandbox',
          recipients: [{
            email: 'clicked@simplysend.email',
            status: 'simulated',
            role: 'to',
            messageId: 'sandbox-123-0-abc12345',
            outcome: 'Click',
          }],
        },
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    global.fetch = fetchMock as any;

    const response = await client.email.send({
      to: 'clicked@simplysend.email',
      from: 'Acme Test <hello@example.test>',
      subject: 'Sandbox click test',
      html: '<p>This email is simulated.</p>',
    });

    assert.strictEqual(response.data?.status, 'simulated');
    assert.strictEqual(response.data?.from, 'Acme Test <hello@example.test>');
    assert.strictEqual(response.data?.totalRecipients, 1);
    assert.strictEqual(response.data?.simulated, true);
    assert.strictEqual(response.data?.environment, 'sandbox');
    assert.strictEqual(response.data?.recipients[0]?.outcome, 'Click');
    assert.strictEqual(response.data?.recipients[0]?.status, 'simulated');
    mock.restoreAll();
  });

  await t.test('should send transactional email with BCC only (BCC-only send)', async () => {
    const client = new SimplySendTransactionalClient({
      accountId: 'acc_123',
      apiKey: 'tapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(options.headers['X-Api-Key'], 'tapi_key_abc');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');

      const body = JSON.parse(options.body);
      assert.strictEqual(body.bcc, 'bcc@example.com');
      assert.strictEqual(body.to, undefined);
      assert.strictEqual(body.cc, undefined);

      return new Response(JSON.stringify({ success: true, data: { messageId: 'msg_999', from: 'sender@domain.com', totalRecipients: 1, recipients: [{ email: 'bcc@example.com', status: 'sent', role: 'bcc', messageId: 'msg_999' }], status: 'sent' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      bcc: 'bcc@example.com',
      from: 'sender@domain.com',
      subject: 'Test subject',
      html: '<h1>Hello</h1>',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data?.recipients[0]?.messageId, 'msg_999');
    mock.restoreAll();
  });

  await t.test('should send transactional email with BCC array', async () => {
    mock.restoreAll();
    const client = new SimplySendTransactionalClient({
      accountId: 'acc_123',
      apiKey: 'tapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://tapi.simplysend.dev/send');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(options.headers['X-Api-Key'], 'tapi_key_abc');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');

      const body = JSON.parse(options.body);
      assert.strictEqual(body.bcc, 'bcc1@example.com, bcc2@example.com');
      assert.strictEqual(body.to, undefined);
      assert.strictEqual(body.cc, undefined);

      return new Response(JSON.stringify({ success: true, data: { messageId: 'msg_999', from: 'sender@domain.com', totalRecipients: 2, recipients: [{ email: 'bcc1@example.com', status: 'sent', role: 'bcc', messageId: 'msg_999' }, { email: 'bcc2@example.com', status: 'sent', role: 'bcc', messageId: 'msg_999' }], status: 'sent' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      bcc: ['bcc1@example.com', 'bcc2@example.com'],
      from: 'sender@domain.com',
      subject: 'Test subject',
      html: '<h1>Hello</h1>',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data?.recipients[0]?.messageId, 'msg_999');
    mock.restoreAll();
  });

  for (const recipients of [
    { cc: 'cc@example.com' },
    { to: 'to@example.com', bcc: 'bcc@example.com' },
    { cc: 'cc@example.com', bcc: 'bcc@example.com' },
    { to: 'to@example.com', cc: 'cc@example.com', bcc: 'bcc@example.com' },
  ]) {
    await t.test(`should defer recipient combination policy to the dispatcher: ${Object.keys(recipients).join(', ')}`, async () => {
      const originalFetch = global.fetch;
      const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'tapi_key_abc' });
      const fetchMock = mock.fn(async (_url: any, options: any) => {
        const body = JSON.parse(options.body);
        for (const [key, value] of Object.entries(recipients)) assert.strictEqual(body[key], value);
        return new Response(JSON.stringify({ success: true, data: { status: 'sent' } }), { status: 201 });
      });
      global.fetch = fetchMock as any;
      try {
        await client.email.send({ ...recipients, from: 'sender@domain.com', subject: 'Test subject', html: '<h1>Hello</h1>' });
        assert.strictEqual(fetchMock.mock.callCount(), 1);
      } finally {
        global.fetch = originalFetch;
      }
    });
  }

  await t.test('should propagate the dispatcher mixed-Bcc rejection', async () => {
    const originalFetch = global.fetch;
    global.fetch = mock.fn(async () => new Response(JSON.stringify({ success: false, error: {
      code: 'MIXED_BCC_RECIPIENTS_DISABLED', message: 'Enable Allow Bcc with To or Cc in Account > Configurations',
    } }), { status: 400 })) as any;
    try {
      const client = new SimplySendTransactionalClient({ accountId: 'acc_123', apiKey: 'tapi_key_abc' });
      await assert.rejects(() => client.email.send({ to: 'to@example.com', bcc: 'bcc@example.com',
        from: 'sender@domain.com', subject: 'Test subject', html: '<h1>Hello</h1>' }),
      (error: any) => error instanceof SimplySendHttpError && error.statusCode === 400);
    } finally {
      global.fetch = originalFetch;
    }
  });

  await t.test('should reject when no TO, CC, or BCC is provided', async () => {
    mock.restoreAll();
    const client = new SimplySendTransactionalClient({
      accountId: 'acc_123',
      apiKey: 'tapi_key_abc',
    });

    await assert.rejects(
      () => client.email.send({
        from: 'sender@domain.com',
        subject: 'Test subject',
        html: '<h1>Hello</h1>',
      }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'to'
    );
  });
});

// ============================================================================
// 2. SimplySendMarketingClient Tests
// ============================================================================
test('SimplySendMarketingClient', async (t) => {
  await t.test('should throw error if accountId is missing', () => {
    assert.throws(
      () => new SimplySendMarketingClient({ accountId: '', apiKey: 'key_123' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'accountId'
    );
  });

  await t.test('should throw error if apiKey is missing', () => {
    assert.throws(
      () => new SimplySendMarketingClient({ accountId: 'acc_123', apiKey: '' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'apiKey'
    );
  });



  await t.test('should send marketing email', async () => {
    const client = new SimplySendMarketingClient({
      accountId: 'acc_123',
      apiKey: 'mapi_key_xyz',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://mapi.simplysend.dev/send');
      assert.strictEqual(options.headers['X-Api-Key'], 'mapi_key_xyz');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');

      const body = JSON.parse(options.body);
      assert.strictEqual(body.subscriptionGroupId, 'group_99');

      return new Response(JSON.stringify({ success: true, data: { jobId: 'msg_888', from: 'sender@domain.com', totalRecipients: 1, recipients: [{ email: 'rec@test.com', status: 'queued', role: 'to' }], status: 'queued' } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      to: 'rec@test.com',
      from: 'sender@domain.com',
      subject: 'sub',
      html: 'html',
      subscriptionGroupId: 'group_99',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data?.jobId, 'msg_888');
    mock.restoreAll();
  });

  await t.test('should expose the sandbox marketing acknowledgement', async () => {
    const client = new SimplySendMarketingClient({
      accountId: 'sandbox_workspace_123',
      apiKey: 'sandbox_mapi_key_abc',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://mapi.simplysend.dev/send');
      assert.strictEqual(options.headers['X-Id'], 'sandbox_workspace_123');
      assert.strictEqual(options.headers['X-Api-Key'], 'sandbox_mapi_key_abc');

      return new Response(JSON.stringify({
        success: true,
        data: {
          message: 'Sandbox marketing email simulated successfully',
          jobId: 'sandbox-mk-123-abc12345',
          from: 'Acme Test <hello@example.test>',
          totalRecipients: 1,
          status: 'simulated',
          simulated: true,
          environment: 'sandbox',
          recipients: [{
            email: 'opened@simplysend.email',
            status: 'simulated',
            role: 'to',
            outcome: 'Open',
          }],
        },
      }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const response = await client.email.send({
      to: 'opened@simplysend.email',
      from: 'Acme Test <hello@example.test>',
      subject: 'Sandbox marketing open test',
      html: '<p>This email is simulated.</p>',
    });

    assert.strictEqual(response.data?.jobId, 'sandbox-mk-123-abc12345');
    assert.strictEqual(response.data?.status, 'simulated');
    assert.strictEqual(response.data?.simulated, true);
    assert.strictEqual(response.data?.environment, 'sandbox');
    assert.strictEqual(response.data?.recipients[0]?.outcome, 'Open');
    mock.restoreAll();
  });

  await t.test('should send marketing email with Idempotency-Key header', async () => {
    const client = new SimplySendMarketingClient({
      accountId: 'acc_123',
      apiKey: 'mapi_key_xyz',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://mapi.simplysend.dev/send');
      assert.strictEqual(options.headers['X-Api-Key'], 'mapi_key_xyz');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');
      assert.strictEqual(options.headers['Idempotency-Key'], 'test-idempotency-uuid-mkt');

      return new Response(JSON.stringify({ success: true, data: { jobId: 'msg_888', from: 'sender@domain.com', totalRecipients: 1, recipients: [{ email: 'rec@test.com', status: 'queued', role: 'to' }], status: 'queued' } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const res = await client.email.send({
      to: 'rec@test.com',
      from: 'sender@domain.com',
      subject: 'sub',
      html: 'html',
      idempotencyKey: 'test-idempotency-uuid-mkt',
    });

    assert.strictEqual(res.success, true);
    mock.restoreAll();
  });
});

// ============================================================================
// 3. SimplySendWebSetupClient Tests
// ============================================================================
test('SimplySendWebSetupClient', async (t) => {
  await t.test('should throw error if accountId is missing', () => {
    assert.throws(
      () => new SimplySendWebSetupClient({ accountId: '', apiKey: 'key_123' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'accountId'
    );
  });

  await t.test('should throw error if apiKey is missing', () => {
    assert.throws(
      () => new SimplySendWebSetupClient({ accountId: 'acc_123', apiKey: '' }),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'apiKey'
    );
  });

  await t.test('should authenticate with apiKey', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/domains');
      assert.strictEqual(options.headers['X-Api-Key'], 'wapi_key_789');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');
      return new Response(JSON.stringify([]), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const res = await client.domains.list();
    assert.deepStrictEqual(res, []);
    mock.restoreAll();
  });

  await t.test('should use the documented verbs for domain creation and feature configuration', async () => {
    const client = new SimplySendWebSetupClient({ accountId: 'acc_123', apiKey: 'wapi_key_789' });
    const calls: Array<{ url: string; method: string }> = [];
    global.fetch = mock.fn(async (url: any, options: any) => {
      calls.push({ url: String(url), method: options.method });
      return new Response(JSON.stringify({ success: true, data: { message: 'ok', verified: true, dnsMatchesLive: true } }), { status: 200 });
    }) as any;

    await client.domains.create({ domain: 'example.com' });
    await client.domains.configureClickTracking('domain_123', true);
    await client.domains.verifyClickTracking('domain_123');
    await client.domains.configureInboundEmail('domain_123', { enabled: true, inboxSubdomain: 'inbound' });
    await client.domains.verifyInboundEmail('domain_123');

    assert.deepStrictEqual(calls.map(({ method }) => method), ['POST', 'PATCH', 'POST', 'PATCH', 'POST']);
    mock.restoreAll();
  });
});

// ============================================================================
// 4. SimplySendWebSetupClient Contacts & Subscribers Tests
// ============================================================================
test('SimplySendWebSetupClient Contacts & Subscribers API', async (t) => {
  const client = new SimplySendWebSetupClient({
    accountId: 'acc_123',
    apiKey: 'wapi_key_789',
  });

  await t.test('contacts.listContacts() should invoke GET /web-setup/contacts', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts?limit=10&cursor=cursor-example');
      assert.strictEqual(options.method, 'GET');
      return new Response(JSON.stringify({ success: true, data: { message: 'Contacts retrieved successfully', contacts: [], nextCursor: null } }), { status: 200 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.listContacts({ limit: 10, cursor: 'cursor-example' });
    assert.strictEqual(res.success, true);
    mock.restoreAll();
  });

  await t.test('contacts.getContact() should throw validation error if identifier format is invalid', async () => {
    await assert.rejects(
      () => client.contacts.getContact('user@test.com'),
      (err: any) => err instanceof SimplySendValidationError && err.field === 'contactId'
    );
  });

  await t.test('contacts.getContact() should invoke GET /web-setup/contacts/{contactIdentifier}', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts/ct_example');
      assert.strictEqual(options.method, 'GET');
      return new Response(JSON.stringify({ success: true, data: { contact: { contactId: 'ct_example', details: [] } } }), { status: 200 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.getContact('ct_example');
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.contact.contactId, 'ct_example');
    mock.restoreAll();
  });

  await t.test('contacts.createContact() should invoke POST /web-setup/contacts', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts');
      assert.strictEqual(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.deepStrictEqual(body.emails, ['user@test.com']);
      assert.strictEqual(body.firstName, 'John');
      return new Response(JSON.stringify({ success: true, data: { contact: { email: 'user@test.com', firstName: 'John' } } }), { status: 201 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.createContact({ emails: ['user@test.com'], phones: [], addresses: [], firstName: 'John' });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.contact.firstName, 'John');
    mock.restoreAll();
  });

  await t.test('contacts.updateContact() should invoke PATCH /web-setup/contacts/{contactIdentifier}', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts/ct_example');
      assert.strictEqual(options.method, 'PATCH');
      const body = JSON.parse(options.body);
      assert.strictEqual(body.firstName, 'John');
      return new Response(JSON.stringify({ success: true, data: { contact: { contactId: 'ct_example', details: [], firstName: 'John' } } }), { status: 200 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.updateContact('ct_example', { firstName: 'John' });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.contact.firstName, 'John');
    mock.restoreAll();
  });

  await t.test('contacts.deleteContacts() should invoke DELETE with an ID array', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts');
      assert.strictEqual(options.method, 'DELETE');
      assert.deepEqual(JSON.parse(options.body), { contactIds: ['ct_example'] });
      return new Response(JSON.stringify({ success: true, data: { message: 'Deleted', results: [{ contactId: 'ct_example', deleted: true }] } }), { status: 200 });
    });
    global.fetch = fetchMock as any;
    const res = await client.contacts.deleteContacts(['ct_example']);
    assert.strictEqual(res.data.results[0].deleted, true);
    mock.restoreAll();
  });

  await t.test('contacts.createSubscriberGroup() should invoke POST /web-setup/contacts/subscription-groups', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts/subscription-groups');
      assert.strictEqual(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.strictEqual(body.name, 'Newsletter');
      return new Response(JSON.stringify({ success: true, data: { group: { name: 'Newsletter', subscriptionGroupId: 'list_123' } } }), { status: 201 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.createSubscriberGroup({ name: 'Newsletter' });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.group.subscriptionGroupId, 'list_123');
    mock.restoreAll();
  });

  await t.test('contacts.addSubscriber() should invoke POST /web-setup/contacts/subscription-groups/{id}/subscriptions', async () => {
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/contacts/subscription-groups/list_123/subscriptions');
      assert.strictEqual(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.strictEqual(body.email, 'sub@test.com');
      return new Response(JSON.stringify({ success: true, data: { message: 'Added', subscription: { email: 'sub@test.com' } } }), { status: 201 });
    });
    global.fetch = fetchMock as any;

    const res = await client.contacts.addSubscriber('list_123', { contactId: 'ct_123', email: 'sub@test.com', consent: { method: 'web_form', details: 'Signup form' } });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.data.subscription.email, 'sub@test.com');
    mock.restoreAll();
  });

  await t.test('subscription methods use an exact email in the JSON body', async () => {
    const selector = { type: 'email', value: 'family@example.com' } as const;
    const root = 'https://wapi.simplysend.dev/web-setup/contacts/subscription-groups/list_123/subscriptions';
    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.equal(url, root + (options.method === 'POST' ? '/lookup' : ''));
      const body = JSON.parse(options.body);
      assert.equal(body.type, selector.type);
      assert.equal(body.value, selector.value);
      if (options.method === 'PATCH') assert.equal(body.isActive, false);
      return new Response(JSON.stringify({ success: true, data: { message: 'OK', subscription: { email: selector.value } } }), { status: 200 });
    });
    global.fetch = fetchMock as any;
    assert.equal((await client.contacts.getSubscriber('list_123', selector)).data.subscription.email, selector.value);
    await client.contacts.updateSubscriber('list_123', { ...selector, isActive: false });
    await client.contacts.deleteSubscriber('list_123', selector);
    assert.equal(fetchMock.mock.calls.length, 3);
    mock.restoreAll();
  });
});

// ============================================================================
// 5. SimplySendWebSetupClient Compliance Templates API
// ============================================================================
test('SimplySendWebSetupClient Compliance Templates API', async (t) => {
  await t.test('complianceTemplates.list() should invoke GET /web-setup/compliance-templates', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/compliance-templates');
      assert.strictEqual(options.method, 'GET');
      assert.strictEqual(options.headers['X-Api-Key'], 'wapi_key_789');
      assert.strictEqual(options.headers['X-Id'], 'acc_123');

      return new Response(JSON.stringify({ success: true, data: { templates: [] } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const res = await client.complianceTemplates.list();
    assert.deepStrictEqual(res.data.templates, []);
    mock.restoreAll();
  });

  await t.test('complianceTemplates.list() should pass type query parameter', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any) => {
      assert.ok(url.toString().includes('type=unsubscribe'));
      return new Response(JSON.stringify({ success: true, data: { templates: [] } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    await client.complianceTemplates.list({ type: 'unsubscribe' });
    mock.restoreAll();
  });

  await t.test('complianceTemplates.list() should pass domain query parameter', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any) => {
      assert.ok(url.toString().includes('domain=acme.com'));
      return new Response(JSON.stringify({ success: true, data: { templates: [] } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    await client.complianceTemplates.list({ domain: 'acme.com' });
    mock.restoreAll();
  });

  await t.test('complianceTemplates.create() should invoke POST /web-setup/compliance-templates', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/compliance-templates');
      assert.strictEqual(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.strictEqual(body.name, 'Unsubscribe Footer');
      assert.strictEqual(body.type, 'unsubscribe');
      assert.strictEqual(body.htmlContent, '<p><a href="{{unsubscribeUrl}}">Unsubscribe</a></p>');

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            template: {
              templateId: 'compliance_123',
              name: 'Unsubscribe Footer',
              type: 'unsubscribe',
              htmlContent: '<p><a href="{{unsubscribeUrl}}">Unsubscribe</a></p>',
              isDefault: true,
            },
          },
        }),
        { status: 201 }
      );
    });

    global.fetch = fetchMock as any;

    const res = await client.complianceTemplates.create({
      name: 'Unsubscribe Footer',
      type: 'unsubscribe',
      htmlContent: '<p><a href="{{unsubscribeUrl}}">Unsubscribe</a></p>',
    });
    assert.strictEqual(res.data.template.templateId, 'compliance_123');
    mock.restoreAll();
  });

  await t.test('complianceTemplates.update() should invoke PATCH /web-setup/compliance-templates/{id}', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/compliance-templates/compliance_123');
      assert.strictEqual(options.method, 'PATCH');

      return new Response(
        JSON.stringify({ success: true, data: { template: { templateId: 'compliance_123', name: 'Updated' } } }),
        { status: 200 }
      );
    });

    global.fetch = fetchMock as any;

    const res = await client.complianceTemplates.update('compliance_123', {
      name: 'Updated',
      type: 'unsubscribe',
      htmlContent: '<p>Updated</p>',
    });
    assert.strictEqual(res.data.template.name, 'Updated');
    mock.restoreAll();
  });

  await t.test('complianceTemplates.delete() should invoke DELETE /web-setup/compliance-templates/{id}', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async (url: any, options: any) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/compliance-templates/compliance_123');
      assert.strictEqual(options.method, 'DELETE');

      return new Response(JSON.stringify({ success: true, data: { message: 'Compliance template deleted', templateId: 'compliance_123' } }), { status: 200 });
    });

    global.fetch = fetchMock as any;

    const res = await client.complianceTemplates.delete('compliance_123');
    assert.strictEqual(res.data.message, 'Compliance template deleted');
    mock.restoreAll();
  });
});

// ============================================================================
// 6. HTTP Errors & Wrapping
// ============================================================================
test('SimplySend Client Error Wrapping', async (t) => {
  await t.test('should preserve the marketing job ID on a tracked API error', async (t) => {
    const client = new SimplySendMarketingClient({ accountId: 'acc_123', apiKey: 'key_123' });
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({
      success: false,
      error: { code: 'ALL_RECIPIENTS_SUPPRESSED', details: { jobId: 'job_123' } },
    }), { status: 400 }));

    await assert.rejects(
      () => client.email.send({ to: 'to@test.com', subject: 'test', html: 'test', from: 'sender@test.com' }),
      (error: unknown) => {
        assert.ok(error instanceof SimplySendHttpError);
        assert.strictEqual(error.statusCode, 400);
        assert.strictEqual(error.reasonCode, 'ALL_RECIPIENTS_SUPPRESSED');
        assert.ok(error.body.error && typeof error.body.error === 'object');
        const details = error.body.error.details;
        assert.ok(details && !Array.isArray(details));
        assert.strictEqual(details.jobId, 'job_123');
        return true;
      },
    );
  });

  await t.test('should wrap non-2xx responses into SimplySendHttpError', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });

    const fetchMock = mock.fn(async () => {
      return new Response(
        JSON.stringify({
          success: false,
          error: {
            code: 'ACCOUNT_SUSPENDED',
            message: 'Account Suspended',
          },
        }),
        { status: 403 }
      );
    });

    global.fetch = fetchMock as any;

    await assert.rejects(
      () => client.getUseCases(),
      (err: any) => {
        return (
          err instanceof SimplySendHttpError &&
          err.statusCode === 403 &&
          err.reasonCode === 'ACCOUNT_SUSPENDED' &&
          err.message === 'Account Suspended'
        );
      }
    );

    mock.restoreAll();
  });
});

test('SimplySend Web Setup Deliverability API', async (t) => {
  await t.test('sends recipient investigation email only in the POST body', async () => {
    const client = new SimplySendWebSetupClient({
      accountId: 'acc_123',
      apiKey: 'wapi_key_789',
    });
    const fetchMock = mock.fn(async (url: string, options: RequestInit) => {
      assert.strictEqual(url, 'https://wapi.simplysend.dev/web-setup/deliverability/recipients/investigate');
      assert.strictEqual(options.method, 'POST');
      assert.strictEqual(url.includes('recipient%40example.com'), false);
      assert.deepStrictEqual(JSON.parse(String(options.body)), {
        email: 'recipient@example.com',
        accountType: 'transactional',
        limit: 25,
        cursor: 'opaque-cursor',
      });
      return new Response(JSON.stringify({
        success: true,
        data: {
          accountType: 'transactional',
          recipientEmail: 'recipient@example.com',
          window: { from: '2026-07-26T00:00:00.000Z', to: '2026-08-25T00:00:00.000Z' },
          currentSuppression: null,
          last30Days: { sent: 0, delivered: 0, bounced: 0, complained: 0, unsubscribed: 0, suppressed: 0, other: 0 },
          messages: [],
          nextCursor: null,
        },
      }), { status: 200 });
    });
    global.fetch = fetchMock as any;

    const response = await client.deliverability.investigateRecipient({
      email: 'recipient@example.com',
      accountType: 'transactional',
      limit: 25,
      cursor: 'opaque-cursor',
    });

    assert.strictEqual(response.data.recipientEmail, 'recipient@example.com');
    mock.restoreAll();
  });
});

// Region selection must keep credentials on the selected installation, including WAPI paths.
test('regional clients use the matching endpoint and preserve explicit baseUrl overrides', async () => {
  const originalFetch = global.fetch;
  try {
    for (const region of ['us', 'au', 'ca', 'eu'] as const) {
      const origin = (api: string) => region === 'us' ? `https://${api}.simplysend.dev` : `https://${region}-${api}.simplysend.dev`;
      const urls: string[] = [];
      global.fetch = (async (url: string, options: RequestInit) => {
        assert.strictEqual(options.redirect, 'error');
        urls.push(String(url));
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }) as any;
      const config = { accountId: 'regional-account', apiKey: 'regional-key', region };
      await new SimplySendTransactionalClient(config).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
      await new SimplySendMarketingClient(config).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
      await new SimplySendWebSetupClient(config).domains.list();
      assert.deepStrictEqual(urls, [`${origin('tapi')}/send`, `${origin('mapi')}/send`, `${origin('wapi')}/web-setup/domains`]);
      urls.length = 0;
      await new SimplySendTransactionalClient({ ...config, baseUrl: 'https://custom.example.com' }).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
      await new SimplySendMarketingClient({ ...config, baseUrl: 'https://custom.example.com' }).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
      await new SimplySendWebSetupClient({ ...config, baseUrl: 'https://custom.example.com/web-setup' }).domains.list();
      assert.deepStrictEqual(urls, ['https://custom.example.com/send', 'https://custom.example.com/send', 'https://custom.example.com/web-setup/domains']);
    }
    const defaultUrls: string[] = [];
    global.fetch = (async (url: string) => {
      defaultUrls.push(String(url));
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    }) as any;
    const defaultConfig = { accountId: 'regional-account', apiKey: 'regional-key' };
    await new SimplySendTransactionalClient(defaultConfig).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
    await new SimplySendMarketingClient(defaultConfig).email.send({ from: 'sender@example.com', to: 'recipient@example.com', subject: 'test', html: 'test' });
    await new SimplySendWebSetupClient(defaultConfig).domains.list();
    assert.deepStrictEqual(defaultUrls, ['https://tapi.simplysend.dev/send', 'https://mapi.simplysend.dev/send', 'https://wapi.simplysend.dev/web-setup/domains']);
    for (const Client of [SimplySendTransactionalClient, SimplySendMarketingClient, SimplySendWebSetupClient]) {
      assert.throws(() => new Client({ accountId: 'account', apiKey: 'key', region: 'invalid' as any }), (err: any) => err instanceof SimplySendValidationError && err.field === 'region');
    }
  } finally {
    global.fetch = originalFetch;
  }
});

test('Web Setup rejects resource IDs that are not a single path segment', async (t) => {
  const client = new SimplySendWebSetupClient({ accountId: 'account', apiKey: 'key' });
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  await assert.rejects(() => client.domains.get('..'), { name: 'SimplySendValidationError', field: 'domainId' });
  await assert.rejects(() => client.webhooks.delete('group/item'), { name: 'SimplySendValidationError', field: 'webhookId' });
  await assert.rejects(() => client.complianceTemplates.get('template?query'), { name: 'SimplySendValidationError', field: 'templateId' });
  assert.strictEqual(fetchMock.mock.callCount(), 0);
});

test('regional domain use cases retain public IDs and support the array convenience method', async () => {
  const originalFetch = globalThis.fetch;
  const useCases = [{ id: 'TX-AU-SYD-1', useCase: 'tx', useCaseName: 'transactional', description: 'Transactional emails', canSendEmail: true }];
  globalThis.fetch = (async (url: string | URL | Request) => {
    assert.match(String(url), /au-wapi.*\/use-cases$/);
    return new Response(JSON.stringify({ success: true, data: { useCases, message: 'Available use cases' } }), { status: 200 });
  }) as typeof fetch;
  try {
    const client = new SimplySendWebSetupClient({ accountId: 'test', apiKey: 'test', region: 'au' });
    assert.deepEqual((await client.domains.getUseCases()).data.useCases, useCases);
    assert.deepEqual(await client.getUseCases(), useCases);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Web Setup list methods expose cursor pagination', async () => {
  const client = new SimplySendWebSetupClient({ accountId: 'acc_123', apiKey: 'wapi_key_789' });
  const calls: string[] = [];
  const originalFetch = global.fetch;
  global.fetch = (async (url: string | URL | Request) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ success: true, data: { message: 'Retrieved', nextCursor: null } }), { status: 200 });
  }) as typeof fetch;
  try {
    const query = { limit: 25, cursor: 'continuation' };
    await client.domains.list(query);
    await client.domainGroups.list(query);
    await client.domainGroups.getByOwner('owner-1', query);
    await client.webhooks.list(query);
    for (const url of calls) {
      const parsed = new URL(url);
      assert.equal(parsed.searchParams.get('limit'), '25');
      assert.equal(parsed.searchParams.get('cursor'), 'continuation');
    }
    assert.equal(calls.length, 4);
  } finally {
    global.fetch = originalFetch;
  }
});

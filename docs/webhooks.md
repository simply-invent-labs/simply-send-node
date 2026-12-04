# Unsubscribe webhooks

The `email_unsubscribed` event may include `data.object.resubscribeUrl`. This optional URL opens a page where the recipient can request a confirmation email. The recipient stays unsubscribed until they confirm from their inbox.

Treat the URL as private. Only share it with the recipient named in the event, and handle events where it is absent. See the [webhook payload reference](https://simplysend.dev/docs/api/webhooks#payload-email-unsubscribed) for an example.

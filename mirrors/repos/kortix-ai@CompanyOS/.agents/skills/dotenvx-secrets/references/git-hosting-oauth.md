# Git hosting OAuth clients

GitLab and Bitbucket repository connections use deployment-owned OAuth clients.
Their availability comes from `KORTIX_OAUTH_CLIENTS` in the API environment.
A provider appears as configured when its entry contains both nonempty
`client_id` and `client_secret`. No code change enables a configured provider.
GitHub uses the existing GitHub App connection instead of these OAuth entries.

## Configure a client

Create a separate vendor OAuth application for each deployment environment.
Set its callback URL to the API's public origin followed by:

```text
/v1/connectors/oauth2/callback
```

For example, an API served at `https://api.example.test` requires
`https://api.example.test/v1/connectors/oauth2/callback`.
The callback must use the **same API host that receives the authenticated
connect request**. The browser-binding cookie is host-only, HttpOnly,
SameSite=Lax, and expires after 10 minutes. A different callback host cannot
receive that cookie and the callback fails closed with `invalid_state`.
Do not use the frontend host as the callback host.

The API derives the callback origin from `KORTIX_OAUTH_CALLBACK_ORIGIN`,
falling back to `KORTIX_URL`. Keep that origin consistent with the API origin
used by clients. `FRONTEND_URL` is the allowed origin for the final `return_to`
page, not the OAuth callback.

Merge the following entries into the existing JSON value; preserve other
clients such as `google`. Placeholders below are not usable credentials.

```json
{
  "gitlab": {
    "client_id": "<gitlab-application-id>",
    "client_secret": "<gitlab-application-secret>"
  },
  "bitbucket": {
    "client_id": "<bitbucket-consumer-key>",
    "client_secret": "<bitbucket-consumer-secret>"
  }
}
```

- **GitLab.com:** enable `api`, `read_repository`, and `write_repository`.
  The API requests those scopes on the authorization request. Token exchange
  uses client-secret POST authentication and PKCE S256.
- **Bitbucket Cloud:** configure the consumer with repository read, write,
  and admin permissions. Admin permission is needed to create repositories.
  Permissions belong to the consumer configuration; the API does not send an
  OAuth `scope` parameter. Token exchange uses HTTP Basic client
  authentication and the shared authorization-code lifecycle.

These adapters target GitLab.com and Bitbucket Cloud. They do not configure
self-managed GitLab hosts or Bitbucket Data Center.

Follow the parent secrets skill when storing the JSON: encrypt tracked
`.env*` values with dotenvx, or use the deployment's approved secret store.
Never paste credentials into source, screenshots, logs, or issue comments.
Changing a local encrypted profile does not update a running deployment.
No production secret change is part of this setup reference.

## Verify without exposing credentials

As an account owner/admin, request
`GET /v1/projects/<workspace_id>/git/providers`. A configured provider returns
`configured: true`; an absent client returns `configured: false` and
`missing_secrets` containing field names only. This check proves configuration
presence, not that vendor credentials or permissions are valid.

Complete Connect in the same browser, then confirm `connected: true` and a
`connection_id`. List repositories and verify an exact writable repository
before migration. Repository creation is private and empty. Bitbucket
creation requires a workspace `namespace`; GitLab's optional namespace is its
numeric namespace ID.

One source connection owns the refresh lifecycle. Destination workspaces
reference it rather than copying rotating refresh tokens. Disconnecting or
deleting a referenced source is refused; reconnect the destination repository
through another sign-in before removing the source.

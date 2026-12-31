# Models and providers

Use a DeepSeek account or API key, or connect any OpenAI- or Anthropic-compatible service. When the engine supports it, you can also sign in with a ChatGPT, Claude or Grok subscription. For models in custom providers, set the context, image input and thinking levels yourself.

Providers are stored in the current host's engine. On a remote host, you manage that host's providers.

The current host supplies the list of subscriptions. If Grok is listed, tap **Sign in** and open the verification page. Authorize with your SuperGrok or X Premium account. If prompted for a device code, copy the code shown in the app. Older hosts and hosts with only xAI API key support do not show this sign-in option.

## Switch models and thinking effort

On a phone, tap into the composer and tap the model under it; on a tablet or wider screen, tap the model capsule at the top right; or type `/model` to open **Choose model**:

- With several providers, pick a provider at the top, then a model. Switching providers alone doesn't change the current model.
- To start with the model, tap **Search models** → **By model**. Expand a name to see its channels and their original model IDs, then choose a channel and the supported thinking effort. This option appears when you have several channels.
- Tapping a model takes effect at once. If the model has more than one level, **Thinking effort** appears below.

Typing `/model` in the composer opens it too.

## New chat defaults

<!-- nav: commonSettings,hubSettingsProviders -->
The top of `Settings › Models` shows **New chat defaults (last choice)**. The model and thinking effort are stored on the current host, not in a second global preference on the phone.

- **Last choice** is the default mode. Changing a chat's model or thinking effort makes the host remember that choice for newly created chats.
- **Fixed default** appears only on engines that support it. Temporary model changes in a chat no longer overwrite these defaults.
- Tap the model row, edit the model and thinking effort in the same model picker, then tap **Save**. Editing defaults here does not switch the current chat's model.

Saving confirms the host's complete resolved defaults. Editing is disabled when disconnected, read-only, settings cannot be read, or the settings schema is missing. If host base settings or another client make the read-back differ, the app says it could not confirm rather than claiming everything was saved. Older engines only offer the last-choice behavior, without fixed defaults or confirmation of persistence when switching a chat's model. On newer engines, a persistence failure says that the current chat's model changed but new chat defaults were not saved; the current chat keeps the new model.

Switching hosts or reconnecting reads that host's defaults again; unsubmitted choices do not carry over. A deleted model or unavailable provider may require another choice. Permissions keep their separate permission defaults and never inherit temporary session grants.

## Providers

<!-- nav: commonSettings,hubSettingsProviders -->
`Settings › Models` · [Open](dshgo://open/models)

Providers come in three groups:

- **Official**: DeepSeek. Tap it to open your account, where you sign in or enter an API key. On a remote host, this only shows whether that host is set up; configure it on that host.
- OpenAI under **Official**: shown when the local engine supports official ChatGPT sign-in. Sign in with ChatGPT in your browser and allow subscription usage, then choose a model available to that account. This is separate from ChatGPT (Codex) under Subscriptions; existing sign-ins and chats are not migrated. Manage usage and app access in [ChatGPT usage settings](https://chatgpt.com/settings/usage). After signing out, reconnect the same account to keep its app limits, or choose another account. Resetting the local engine does not sign you out of OpenAI; use this provider’s sign-out control to disconnect.
  - If sign-in shows `3p_delegated_access_policy_denied`, ask your workspace administrator to check external app access. If a model is missing after sign-in, tap **Refresh available models** at the top right of the account page. This reads the current host catalog again without changing account permissions.

- **Subscriptions**: shown when the engine supports them and is connected. Tap **Sign in** and follow the steps in your browser. Open a signed-in subscription to see its models or **Sign out**, which removes its models from the model list.
  - Open a signed-in ChatGPT (Codex) or Claude subscription to check its usage. Each window shows the percentage used and the reset time when available. You can refresh it on the same page. Some hosts or accounts may not support usage checks.
  - The connected host supplies the model list. If a new model is missing, update the engine on that host and refresh the models on the subscription page. Thinking depth controls reasoning effort only. It does not select the Fast service tier.
  - To generate images, install the plugin under [Images and video](dshgo://open/media), add the `OpenAI · Image` service and configure its API key. Signing in to a chat subscription does not authorize the image service.
- **Custom**: providers you add, plus ones configured in DSH Web or the engine's config file. Connect to the engine to add one.

If your host offers the built-in OpenCode Go provider, use it for OpenCode Go. The engine supplies the session header for each chat. Avoid setting a fixed `x-opencode-session` for every request, as a custom header overrides the generated value.

## Add a custom provider

<!-- nav: commonSettings,hubSettingsProviders,engineProviderAdd -->
`Settings › Models › Add provider`

1. Under **Compatible protocol**, choose OpenAI, Anthropic, Responses or Vertex, as the service's docs say.
2. Enter the Base URL and API key. A new provider needs an API key. **Name** is optional; it defaults to the domain in the URL. When switching protocols, check the hint below the address. If it includes an endpoint path, Trim suffix removes that path while keeping your gateway and tenant prefix.
3. Tap **Fetch models** and select the models you want. If the service lists none, tap **Add manually** and enter the **Model ID**. When editing a provider, expand “Not returned this time” and check any models you want to remove. A provider may return a partial list. Select all checks only new models.
4. Add at least one model, then tap **Save**.

For Vertex Express, make sure your host supports `google-vertex`. Enter a project ID in Base URL for the `global` location or provide the full URL including the project and location, such as `https://aiplatform.googleapis.com/v1beta1/projects/my-project/locations/global`. Enter your API key and tap **Add manually** to enter an available model ID. Configure service account JSON on the host and keep it out of the API key field.

If a provider rejects the `developer` role, open the custom provider, turn on **Use the system role** and save. This option applies to OpenAI-compatible APIs. Turn it off to let the engine choose the role from the provider and model settings.

With the local gateway, the Base URL can also use HTTP on the host or a trusted private network, such as `http://192.168.1.50:11434/v1`. Check that the machine running the gateway can reach the address. Enter the key in the API key field. Direct connections follow the provider’s own address requirements.

Your new models now appear in **Choose model**.

Press and drag a custom provider to reorder it. In the provider’s details you can also drag its models. The model picker follows this order. The order is saved on this device for each host and leaves the default model and provider configuration unchanged.

Tap the model name in a chat, then tap Search. Use the eye icon to hide or restore a model in this channel on this host. Search still lists every model. The current selection stays visible until you switch.

## Model settings

When adding or editing a provider, expand **Token limits and retries** to set the context length and max output for that provider. A limit on an individual model takes precedence. Clear a provider limit and save to restore the engine default.

Use **Request retries** in the same section. For example, `2` allows up to two additional attempts after the first request fails with an error the host can retry. Enter `0` to disable normal retries for this channel. Clear the field and save to use the host setting. Existing backoff settings, error types and custom retry modes stay in place.

For example, if a service allows up to 64000 output tokens, enter or select `64000`. There is a separate `65536` option. Typing 64K means 64000.

On a custom provider's page, tap a model to adjust:

- **Name**: how it appears in the model list. Leave blank to use the model ID.
- **Context length** accepts a preset or an exact token count. Leave it blank to use the provider setting.
- **Max output** limits the tokens in one response. Leave it blank to use the provider setting.
- **Input**: **Text**, or **Text + image** for models that can view images.
- Turn on **Thinking** to choose **Available levels** for the chat’s **Thinking effort** control. Models that always reason keep their original choices.
- If a model offers **Off**, use **Value when reasoning is off** to set the corresponding request value. Leave it blank for the protocol default. Clear this field if an OpenAI-compatible endpoint rejects `off` for `reasoning_effort`. Enter a value such as `none` or `off` only when the provider requires it. Other reasoning levels are unaffected.

On the provider's page, tap **Save** to apply right away. While adding or editing a provider, tap **Done**; the changes are saved with the provider.

## Test, edit and delete

Tap a provider in the list to open it:

- **Test connection**: reads the model list with the saved key. Uses no tokens.
- To edit, tap the pencil at the top right, or the API key row. Leave the API key blank to keep the saved one.
- **Delete provider**: deletes the provider and its API key. Chats using it will need another model.

Providers configured in DSH Web can only be viewed or deleted here. Providers from the engine's config file can't be deleted here.

## DeepSeek account and API key

Tap DeepSeek under **Official**, or the account card at the top of Settings ([Open](dshgo://open/account)):

- **Sign in with DeepSeek**: sign in with your browser. Needs DSH installed on this phone.
- **DeepSeek API key**: enter one if you haven't; otherwise **Replace key** or **Clear**. Clearing while this phone's engine is running deletes the engine's key too. If the engine isn't running, the engine keeps its key; remove it in DSH Web's model settings.

If you see “Can’t reach DeepSeek”, first check that the local engine is running. If your browser works but sign-in still fails, check whether a firewall, domain filter or VPN restricts network access for DSH Go. The message means the request received no response. It cannot tell you whether your account details or key are valid.

## Custom model windows for the external Codex agent

When Codex starts on a custom channel, the host checks the provider's context and input limits for the models you added. It uses the smaller limit if both are available. If the provider only gives a total context length, Codex reserves some space for output and tools.

If the provider omits these limits, edit the channel and expand **Advanced**. Under **Codex input limit (tokens)**, select a model and enter the usable input token count confirmed by your provider. Clear the value to restore automatic discovery. You can also edit `DSH_GO_CODEX_MODEL_WINDOWS` in **Extra environment**, for example `{"workbuddy/deepseek-v4.1-flash":1000000}`. Manual values take precedence.

Save, then open a new Codex chat to use the new limit. After a gateway switch, new requests go to the new channel immediately. Running Codex chats keep their previous limit until you restart them. You can wait for the current task to finish before restarting. Built-in models and any `model_catalog_json` you set in Codex stay unchanged. Older Codex versions that cannot export the bundled catalog keep their own defaults.

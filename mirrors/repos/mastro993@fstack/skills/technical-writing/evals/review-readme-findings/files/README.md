# Cachet

Cachet is a small caching proxy for internal HTTP APIs. Responses are cached per node and expire after the TTL.

## Installing Cachet

Simply download the binary from the releases page and put it on your PATH, then run `cachet init` to create the config file.

## Configuration

Set `upstream` to the API you want to cache. You should set `CACHET_TOKEN` too, otherwise every request is rejected with a 401.

For the full list of options, click here: https://docs.cachet.example/options

## Running

1. Start the proxy with `cachet serve`.
2. Point your client at the host on port 8443 and send a request!

The response headers shown above tell you whether the response came from the cache.

Clustering support is coming soon.

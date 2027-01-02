#!/usr/bin/env python3
"""Companies your code sends data to that your privacy page does not name. Standard library, no network, writes nothing.

usage: vendor_gap.py --repo FOLDER --page privacy.txt
       vendor_gap.py --sample       an invented app and its page, read from a temporary copy

--repo  the folder with your code. Read are: package lists (package.json, requirements*.txt, pyproject.toml, Pipfile, Gemfile,
        go.mod, composer.json), the NAMES in .env.example, .env.sample and .env.template, hosting files such as vercel.json and
        web addresses of known vendors in your source files. A real .env file is never opened
--page  your privacy page or list of sub-processors, saved as text or HTML

It prints vendor names, what they usually get and the file that gave them away. Never a key, a value or a line of code.

Exit 0: no gap among the vendors this script knows. Exit 1: at least one gap, or a file that could not be read. Exit 2: nothing was compared.
"""
import argparse
import html
import json
import os
import pathlib
import re
import shutil
import sys
import tempfile

# name | usually gets | package names (a trailing * matches a prefix) | start of variable names | web addresses | also called
VENDORS = [tuple(p.strip() for p in line.split("|")) for line in """
Stripe | payment details | stripe @stripe/* stripe-php stripe-go | STRIPE_ | js.stripe.com api.stripe.com |
Paddle | payment details | @paddle/* paddle-* | PADDLE_ | cdn.paddle.com api.paddle.com |
Lemon Squeezy | payment details | @lemonsqueezy/* | LEMONSQUEEZY_ LEMON_SQUEEZY_ | api.lemonsqueezy.com | lemonsqueezy
Razorpay | payment details | razorpay | RAZORPAY_ | checkout.razorpay.com api.razorpay.com |
PayPal | payment details | @paypal/* paypalrestsdk | PAYPAL_ | www.paypal.com/sdk api-m.paypal.com |
Supabase | your database, files and sign-ins | @supabase/* supabase | SUPABASE_ NEXT_PUBLIC_SUPABASE_ VITE_SUPABASE_ | supabase.co |
Firebase | database, sign-ins, usage | firebase firebase-admin @react-native-firebase/* | FIREBASE_ NEXT_PUBLIC_FIREBASE_ | firebaseio.com firebaseapp.com | google cloud
Neon | your database | @neondatabase/* | NEON_ | neon.tech |
PlanetScale | your database | @planetscale/* | PLANETSCALE_ | psdb.cloud |
MongoDB Atlas | your database | | MONGODB_ATLAS_ | mongodb.net | mongodb
Upstash | cached data, queues | @upstash/* upstash-redis | UPSTASH_ | upstash.io |
Amazon Web Services | files, database, mail | @aws-sdk/* aws-sdk boto3 aws-sdk-* | AWS_ | amazonaws.com | aws, amazon
Google Cloud | files, database | @google-cloud/* google-cloud-* | GCP_ GOOGLE_CLOUD_ | storage.googleapis.com |
Microsoft Azure | files, database | @azure/* azure-* | AZURE_ | blob.core.windows.net openai.azure.com | azure
Cloudflare | all traffic, files | wrangler @cloudflare/* cloudflare | CLOUDFLARE_ CF_ | r2.cloudflarestorage.com |
Vercel | all traffic | @vercel/* | VERCEL_ | vercel-storage.com |
OpenAI | what users type | openai @ai-sdk/openai langchain-openai @langchain/openai | OPENAI_ | api.openai.com |
Anthropic | what users type | anthropic @anthropic-ai/* @ai-sdk/anthropic langchain-anthropic @langchain/anthropic | ANTHROPIC_ CLAUDE_ | api.anthropic.com |
Google Gemini | what users type | @google/genai @google/generative-ai google-genai google-generativeai @ai-sdk/google | GEMINI_ | generativelanguage.googleapis.com | gemini, google ai
Mistral | what users type | @mistralai/* mistralai | MISTRAL_ | api.mistral.ai |
Groq | what users type | groq-sdk groq @ai-sdk/groq | GROQ_ | api.groq.com |
OpenRouter | what users type | @openrouter/* | OPENROUTER_ | openrouter.ai |
Replicate | what users upload | replicate | REPLICATE_ | api.replicate.com |
ElevenLabs | text and voices | elevenlabs @elevenlabs/* | ELEVENLABS_ | api.elevenlabs.io |
Pinecone | text pieces for search | @pinecone-database/* pinecone pinecone-client | PINECONE_ | pinecone.io |
Resend | mail addresses and mails | resend | RESEND_ | api.resend.com |
SendGrid | mail addresses and mails | @sendgrid/* sendgrid | SENDGRID_ | api.sendgrid.com | twilio
Postmark | mail addresses and mails | postmark postmarker | POSTMARK_ | api.postmarkapp.com |
Mailgun | mail addresses and mails | mailgun.js mailgun-js | MAILGUN_ | api.mailgun.net |
Mailchimp | mail addresses | @mailchimp/* mailchimp-marketing | MAILCHIMP_ | list-manage.com api.mailchimp.com |
Brevo | mail addresses | @getbrevo/* sib-api-v3-sdk | BREVO_ SENDINBLUE_ | api.brevo.com | sendinblue
Loops | mail addresses | loops | LOOPS_ | app.loops.so | loops.so
Twilio | phone numbers and texts | twilio @twilio/* | TWILIO_ | api.twilio.com |
Sentry | errors, often with user data | @sentry/* sentry-sdk sentry-ruby | SENTRY_ NEXT_PUBLIC_SENTRY_ | sentry.io |
Datadog | logs | dd-trace ddtrace @datadog/* | DD_API_ DATADOG_ | datadoghq.com |
LogRocket | recordings of screens | logrocket | LOGROCKET_ | cdn.logrocket.io |
PostHog | what users do | posthog-js posthog-node posthog | POSTHOG_ NEXT_PUBLIC_POSTHOG_ VITE_POSTHOG_ | posthog.com |
Mixpanel | what users do | mixpanel mixpanel-browser | MIXPANEL_ | api.mixpanel.com |
Amplitude | what users do | @amplitude/* amplitude-js | AMPLITUDE_ | api.amplitude.com |
Segment | what users do | @segment/* analytics-node | SEGMENT_ | cdn.segment.com |
Google Analytics | what visitors do | react-ga react-ga4 @next/third-parties | GA_ NEXT_PUBLIC_GA_ GOOGLE_ANALYTICS_ | googletagmanager.com google-analytics.com |
Plausible | visits | plausible-tracker next-plausible | PLAUSIBLE_ | plausible.io/js |
Microsoft Clarity | recordings of screens | @microsoft/clarity react-microsoft-clarity | CLARITY_ NEXT_PUBLIC_CLARITY_ | clarity.ms | clarity
Hotjar | recordings of screens | @hotjar/* react-hotjar | HOTJAR_ | static.hotjar.com |
Meta Pixel | what visitors do | react-facebook-pixel | META_PIXEL_ FACEBOOK_PIXEL_ NEXT_PUBLIC_META_PIXEL_ | connect.facebook.net | facebook, meta platforms
Intercom | chats with customers | @intercom/* intercom-client react-use-intercom | INTERCOM_ | widget.intercom.io |
Crisp | chats with customers | crisp-sdk-web crisp-api | CRISP_ | client.crisp.chat |
HubSpot | contacts | @hubspot/* hubspot-api-client | HUBSPOT_ | js.hs-scripts.com api.hubapi.com |
Slack | messages you send there | @slack/* slack-sdk slack_sdk | SLACK_ | hooks.slack.com |
Clerk | sign-ins | @clerk/* | CLERK_ NEXT_PUBLIC_CLERK_ | clerk.accounts.dev |
Auth0 | sign-ins | auth0 @auth0/* auth0-python | AUTH0_ | auth0.com | okta
WorkOS | sign-ins | @workos-inc/* workos | WORKOS_ | api.workos.com |
Algolia | what is searchable | algoliasearch | ALGOLIA_ | algolia.net |
Cloudinary | pictures | cloudinary next-cloudinary | CLOUDINARY_ | res.cloudinary.com |
""".strip().splitlines()]
HOSTING = {"vercel.json": "Vercel", "wrangler.toml": "Cloudflare", "wrangler.json": "Cloudflare", "wrangler.jsonc": "Cloudflare", "firebase.json": "Firebase",
           "netlify.toml": "Netlify", "fly.toml": "Fly.io", "render.yaml": "Render", "railway.json": "Railway", "railway.toml": "Railway"}
SKIP = {".git", "node_modules", "vendor", "dist", "build", "out", ".next", ".venv", "venv", "__pycache__", "coverage", "target", ".turbo", ".vercel", ".wrangler"}
SOURCE = {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro", ".html", ".py", ".rb", ".php", ".go"}
ENV_NAMES = {".env.example", ".env.sample", ".env.template"}
LISTS = {"pyproject.toml", "Pipfile", "Gemfile", "go.mod"}


def packages(path, text):
    """Names in a package list. Tools that only run on the developer's machine (devDependencies) are left out."""
    if path.name in ("package.json", "composer.json"):
        data = json.loads(text)
        if not isinstance(data, dict):
            raise ValueError
        found = set()
        for key in ("dependencies", "optionalDependencies", "peerDependencies", "require"):
            part = data.get(key) or {}
            found |= set(part) if isinstance(part, dict) else set()
        return {x.split("/", 1)[1] if path.name == "composer.json" and "/" in x else x for x in found}
    lines = (line.split("#", 1)[0] for line in text.splitlines())
    return {m.lower() for line in lines for m in re.findall(r"(?<![\w./-])[A-Za-z][\w.-]*", line)}


def named(wanted, have):
    return any(any(h.startswith(w[:-1]) for h in have) if w.endswith("*") else w in have for w in wanted.split())


def scan(root):
    """({vendor: first file that names it}, [files that could not be read], number of files read)"""
    found, unread, n = {}, [], 0
    own = pathlib.Path(__file__).resolve()
    for folder, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in SKIP)
        for name in sorted(files):
            path = pathlib.Path(folder, name)
            rel = path.relative_to(root).as_posix()
            if name in HOSTING:
                found.setdefault(HOSTING[name], rel)
            is_list = name in LISTS or name in ("package.json", "composer.json") or re.fullmatch(r"requirements.*\.txt", name)
            if not (is_list or name in ENV_NAMES or path.suffix in SOURCE) or path.resolve() == own:
                continue
            try:
                if path.stat().st_size > 2_000_000:
                    raise ValueError
                text = path.read_text(encoding="utf-8")
                have = packages(path, text) if is_list else set()
            except (OSError, ValueError):  # broken JSON and wrong encodings are ValueErrors too
                unread.append(rel)
                continue
            n += 1
            keys = set(re.findall(r"^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=", text, re.M)) if name in ENV_NAMES else set()
            for vendor, _, pk, env, hosts, _ in VENDORS:
                if vendor in found:
                    continue
                if (is_list and named(pk, have)) or any(k.startswith(e) for e in env.split() for k in keys) or (path.suffix in SOURCE and any(h in text for h in hosts.split())):
                    found[vendor] = rel
    return found, unread, n


def on_page(text):
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>|<[^>]+>", " ", text)
    text = " ".join(html.unescape(text).lower().split())
    names = {v[0]: [v[0]] + [x.strip() for x in v[5].split(",") if x.strip()] for v in VENDORS}
    names.update({v: [v] for v in HOSTING.values() if v not in names})
    return {v for v, words in names.items() if any(re.search(r"(?<!\w)" + re.escape(w.lower()) + r"(?!\w)", text) for w in words)}, text


def sample():
    """The invented app. The crew's hub refuses a file name with a dot in front, so .env.example is env.example in the skill."""
    kept = pathlib.Path(__file__).resolve().with_name("sample-app")
    if not kept.is_dir():
        print(f"vendor_gap: no folder at {kept}", file=sys.stderr)
        return 2
    with tempfile.TemporaryDirectory() as t:
        app = pathlib.Path(shutil.copytree(kept, pathlib.Path(t, "app")))
        (app / "env.example").rename(app / ".env.example")
        return main(["--repo", str(app), "--page", str(app / "privacy.txt")])


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo")
    ap.add_argument("--page")
    ap.add_argument("--sample", action="store_true", help="read the invented app instead of yours")
    a = ap.parse_args(argv)
    if a.sample and (a.repo or a.page) or not a.sample and not (a.repo and a.page):
        ap.error("give --repo and --page, or --sample alone")
    if a.sample:
        return sample()
    root = pathlib.Path(a.repo)
    try:
        listed, words = on_page(pathlib.Path(a.page).read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeDecodeError) as e:
        print(f"vendor_gap: cannot read the page ({e.__class__.__name__})", file=sys.stderr)
        return 2
    if len(words) < 40:
        print("vendor_gap: the page has almost no text. A page built by JavaScript must be saved as text from the browser", file=sys.stderr)
        return 2
    if not root.is_dir():
        print("vendor_gap: --repo is not a folder", file=sys.stderr)
        return 2
    found, unread, n = scan(root)
    if not n and not found and not unread:
        print("vendor_gap: no package list or source file found in that folder. Nothing was compared", file=sys.stderr)
        return 2
    gets = {v[0]: v[1] for v in VENDORS}
    gap = sorted(set(found) - listed)
    print("IN YOUR CODE, NOT ON YOUR PAGE")
    for v in gap:
        print(f"  {v:<20} usually gets: {gets.get(v, 'all traffic')}. Seen in {found[v]}")
    if not gap:
        print(f"  none of the {len(gets.keys() | set(HOSTING.values()))} vendors this script knows")
    for title, items in (("ON BOTH", sorted(set(found) & listed)), ("ON YOUR PAGE, NOT SEEN IN THE CODE (used outside the code, or gone)", sorted(listed - set(found)))):
        if items:
            print(f"\n{title}\n  " + ", ".join(items))
    if unread:
        print("\nCOULD NOT READ (look yourself)\n  " + "\n  ".join(unread))
    print(f"\n{n} files read. A vendor in the code may be switched off, so check before you change the page. This cannot see tools you use by"
          "\nhand (mail, spreadsheets, support inbox) or vendors it does not know. Add those yourself.")
    return 1 if gap or unread else 0


if __name__ == "__main__":
    sys.exit(main())

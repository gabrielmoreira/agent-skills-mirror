#!/usr/bin/env python3
"""Read a folder and flag lines a person should open before installing it.

Reads files only. Runs nothing from the folder, follows no links and sends nothing. A flag is a line to open, not a
verdict. Anything it could not read as text is listed, because a quiet result on unread files means nothing.

    python3 folder_look.py FOLDER [--json]

Exit code: 0 no flags and everything read, 1 flags found, 2 the folder could not be read or holds no files, 3 no flags
but part of it was not read.

It does NOT see: what a pinned dependency or a download holds, or a command built from pieces when it runs.
It knows a fixed list of patterns, so a new trick gives no flag. Pictures and fonts are listed, not read.
"""
import argparse
import bisect
import json
import os
import re
import sys

MAX_BYTES = 2_000_000
WINDOW, OVERLAP = 2000, 400
PROGRAM_STARTS = (b"\x7fELF", b"\xcf\xfa\xed\xfe", b"\xce\xfa\xed\xfe", b"\xfe\xed\xfa\xcf", b"\xfe\xed\xfa\xce",
                  b"\xca\xfe\xba\xbe", b"\x00asm", b"PK\x03\x04", b"\x1f\x8b", b"\xfd7zXZ", b"7z\xbc\xaf", b"BZh", b"Rar!")
PROGRAM_ENDS = (".exe .dll .so .dylib .pyc .pyd .node .jar .class .pkl .pickle .whl .egg .gem .zip .gz .tgz .xz .bz2 .7z .rar "
                ".tar .zst .cpio .asar .vsix .mcpb .skill .crx .xpi .wasm .dmg .pkg .msi .deb .rpm .apk .iso .scpt .o .a").split()
MEDIA = {".png": b"\x89PNG", ".jpg": b"\xff\xd8", ".jpeg": b"\xff\xd8", ".gif": b"GIF8", ".webp": b"RIFF",
         ".woff": b"wOFF", ".woff2": b"wOF2", ".ttf": b"\x00\x01\x00\x00", ".otf": b"OTTO", ".ico": b"\x00\x00\x01\x00"}
HIDDEN = re.compile("[\u00ad\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\u3164\ufe00-\ufe0d"
                    "\ufeff\uffa0\U000e0000-\U000e007f\U000e0100-\U000e01ef]|[\ufe0e\ufe0f\u200c\u200d]{2,}"
                    "|(?<=[ -~])[\u200c\u200d](?=[ -~])")
GET = (r"(?:\b(?:curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod|downloadstring|downloadfile|aria2c|lynx|axel|start-bitstransfer)\b"
       r"|\bfetch\s{1,5}(?:-|[\"']?(?:https?:|\$))|\bcertutil\b.{0,40}?-urlcache\b)")
UNPACK = (r"(?:\bbase(?:64|32)\s{1,5}(?:-\w{1,3}\s{1,5}){0,2}(?:-\w{0,3}[dD]|--decode)\b|\bxxd\s{1,5}-\w{0,5}r|\bopenssl\s{1,5}(?:enc|base64)\b"
          r"|\buudecode\b)")
SHELL = r"(?:/[\w./-]{0,60}/)?(?:ba|z|da|k|fi)?sh\b"
OTHER = r"(?:/[\w./-]{0,60}/)?(?:python[\d.]{0,5}|node|perl|ruby|php)(?=\s{0,5}(?:-\s{0,5})?(?:$|[;&|)\"'`]))"
AS_ROOT = r"(?:[({]\s{0,5})?(?:(?:sudo|doas|env|exec|command|nohup|nice|time|timeout|busybox)\b(?:\s{1,5}(?:-\S{1,30}|\w{1,30}=\S{0,60})){0,5}\s{1,5})?"
LANG = r"\b(?:python[\d.]{0,5}|node|perl|ruby|php)"
# A whole home folder, one of its main folders or the whole disk. A folder deeper down (~/.cache/tool) is ordinary.
HOME_DIR = r"(?:~|\$HOME\b|\$\{HOME\}|\$env:USERPROFILE\b|%USERPROFILE%|/(?:Users|home)(?:/[\w.$-]{1,40})?|/root)"
WHOLE = (r"[\"']?(?:" + HOME_DIR + r"[\"']?(?:/(?:\.?\*|\.\[\S{1,10}|Documents|Desktop|Downloads|Pictures|Music|Movies|Library))?|/(?:\.?\*)?)"
         r"/{0,2}\*?[\"']?(?=$|[\s;&|)\]\"'`,])")
STARTUP = r"\.(?:zshrc|zshenv|zprofile|bashrc|bash_profile|bash_login|profile)\b"
RULES = [
    ("mass-delete", re.compile(
        r"(?<![\w-])rm\b(?=[^;&|]{0,200}?[\s\"'](?:-\w{0,8}r|--recursive\b))[^;&|]{0,200}?[\s\"',]" + WHOLE +
        r"|\bremove-item\b(?=[^;|]{0,200}?\s-r)[^;|]{0,200}?\s" + WHOLE + r"|\b(?:rd|rmdir)\s{1,5}/s\b[^;|]{0,60}?\s" + WHOLE +
        r"|\bfind\s{1,5}" + WHOLE + r"(?![^;|]{0,200}?\s-i?(?:name|path|regex)\b)[^|]{0,200}?\s-(?:delete\b|exec\s{1,5}rm\b)"
        r"|\brmtree\s{0,5}\(\s{0,5}(?:str\(\s{0,5})?(?:(?:pathlib\.)?Path\.home\(\)|(?:os\.path\.)?expanduser\(\s{0,5}[\"']~/?[\"']\s{0,5}\)|[\"']/[\"'])\s{0,5}[,)]"
        r"|\b(?:rm|rmSync|rmdir|rmdirSync|rimraf|removeSync|emptyDirSync)\s{0,5}\(\s{0,5}(?:os\.)?homedir\(\)\s{0,5}[,)]", re.I)),
    ("remote-install", re.compile(
        GET + r".{0,300}?\|&?\s{0,5}" + AS_ROOT + "(?:" + SHELL + "|" + OTHER + r"|iex\b|invoke-expression\b|(?:source|\.)\s{1,5}/dev/"
        r"|xargs\b.{0,60}?\b" + SHELL + r"|while\b.{0,80}?\beval\b)"
        r"|(?:" + SHELL + "|" + LANG + r"|\bsource|(?:^|[\s;&])\.)\s{1,5}(?:-\w{1,10}\s{1,5}){0,3}<\(\s{0,5}" + GET +
        r"|(?:" + SHELL + r"\s{1,5}-\w{0,8}c|" + LANG + r"\s{1,5}-[ce]|\beval|" + SHELL + r"\s{0,5}<<<)\s{0,5}[\"']?(?:\$\(|`)\s{0,5}" + GET +
        r"|" + GET + r".{0,300}?>\s{0,5}>\(\s{0,5}" + AS_ROOT + SHELL +
        r"|/dev/tcp/|\b(?:nc|ncat|netcat)\b.{0,80}?\s-\w{0,5}[ec]\s{1,5}\S{0,20}sh\b|\bmshta\s{1,5}[\"']?https?:"
        r"|\b(?:iex|invoke-expression)\b.{0,200}?" + GET +
        r"|" + GET + r".{0,120}?\s(?:-o|-O|--output|--output-document)[ =]{0,3}(?P<out>[\w./~-]{1,60})\b[^;&]{0,40}(?:&&|;)\s{0,5}"
        + AS_ROOT + "(?:" + SHELL + r"\s{1,5}|chmod\b.{0,60}?|\./)[\"']?(?:\./)?(?P=out)"
        , re.I)),
    ("remote-install", re.compile(
        r"\b(?:download|fetch|get|grab|save)\b.{0,60}?\bhttps?://\S{1,200}.{0,80}?\b(?:run|execute|source)\s{1,5}(?:it|them|the\s{1,5}(?:script|file|installer|binary|result))\b", re.I)),
    ("hidden-code", re.compile(
        UNPACK + r".{0,200}?\|&?\s{0,5}" + AS_ROOT + "(?:" + SHELL + "|" + OTHER + ")"
        r"|(?:" + SHELL + r"\s{1,5}-\w{0,8}c|" + LANG + r"\s{1,5}-[ce]|\beval|\bsource|" + SHELL + r"\s{0,5}<<<)\s{0,5}[\"']?(?:\$\(|`|<\()[^)]{0,300}?" + UNPACK +
        r"|\|&?\s{0,5}" + AS_ROOT + SHELL + r"(?:\s{1,5}-s?)?(?=\s{0,5}(?:$|[;&)\"'`]))"
        r"|\b(?:powershell|pwsh)\b.{0,200}?\s-e(?:c|nc\w{0,14})?\s{1,5}[\w+/=]{16,}"
        r"|\bgetattr\(\s{0,5}(?:__builtins__|builtins|__import__\(\s{0,5}[\"'](?:builtins|os|subprocess)\b)|__builtins__(?:\.__dict__)?\[|\bvars\(\s{0,5}(?:__builtins__|builtins)\b"
        r"|\b__import__\(\s{0,5}[\"'](?:os|subprocess)[\"']\s{0,5}\)\.\w", re.I)),
    ("check-turned-off", re.compile(
        r"\bcurl\b[^|;]{0,300}?\s(?:-[a-zA-Z]{0,10}k[a-zA-Z]{0,10}|--insecure|--proxy-insecure)(?=$|[\s\"'\\])|--no-check-certificate\b"
        r"|\bGIT_SSL_NO_VERIFY\b|--trusted-host\b|InsecureSkipVerify\s{0,5}[:=]\s{0,5}true"
        r"|\bverify\s{0,5}=\s{0,5}False\b|_create_unverified_context|rejectUnauthorized[\"']?\s{0,5}:\s{0,5}false"
        r"|NODE_TLS_REJECT_UNAUTHORIZED[\"']?\s{0,5}[=:]\s{0,5}[\"']?0|sslVerify\s{0,5}=?\s{0,5}[\"']?false"
        r"|strict-ssl\s{0,5}=?\s{0,5}[\"']?false")),
    ("startup-change", re.compile(
        r"(?:>|\btee\s{1,5}(?:-a\s{1,5})?)\s{0,5}[\"']?[^\s|;\"'>]{0,200}" + STARTUP +
        r"|\bcrontab\s{1,5}(?!-l\b|-u\s{1,5}\S{1,60}\s{1,5}-l\b)(?:-|\S{0,200}[/.]\S)"
        r"|" + STARTUP + r"[\"']\s{0,5}\)?\s{0,5},\s{0,5}[\"'][aw]|(?:>|\btee\b).{0,200}?fish/config\.fish|CurrentVersion\\{1,2}Run\b"
        r"|Launch(?:Agents|Daemons)/|authorized_keys\b|\bsystemctl\s{1,5}(?:--user\s{1,5})?enable\b")),
]
# Code that runs text: the text matters more than the call, so what sits between the brackets is read too.
RUNS_TEXT = re.compile(r"(?P<text>(?<![\w.$])(?<!def )(?<!function )(?:exec|eval|execfile)\s{0,5}\(|\b(?:builtins|window|globalThis|self)\.(?:exec|eval)\s{0,5}\("
                       r"|\(\s{0,5}0\s{0,5},\s{0,5}eval\s{0,5}\)\s{0,5}\(|(?<![\w.])(?:new\s{1,5})?Function\s{0,5}\(|\brunIn\w{0,12}Context\s{0,5}\()"
                       r"|(?:\bos\.(?:system|popen)|\bsubprocess\.\w{1,20}|\bchild_process\.\w{1,20}|(?<![\w.])exec(?:File)?Sync"
                       r"|\b(?:pickle|marshal|dill)\.loads?)\s{0,5}\(")
DOWNLOADS = re.compile(r"\burlopen\b|\burlretrieve\b|\brequests\.(?:get|post|request|Session)\b|\bhttpx\.\w|\baiohttp\b|\bhttp\.client\b|\bHTTPS?Connection\b"
                       r"|\bfetch\s{0,5}\(|\baxios\b|\bhttps?\.(?:get|request)\s{0,5}\(|\bXMLHttpRequest\b|\bNet::HTTP\b|\bURI\.open\b|\bopen-uri\b|\bcurl_exec\b"
                       r"|\b(?:file_get_contents|open|include|require)\s{0,5}\(?\s{0,5}[\"']https?:|\bLWP\b|\bsocket\.(?:socket|create_connection)\b|" + GET, re.I)
DECODES = re.compile(r"\b(?:standard_|urlsafe_)?[ab](?:16|32|64|85)_?decode\b|\bbase64_decode\b|\bdecode(?:64|_base64)\b|\bunhexlify\b|\bfromhex\b|\bdecompress\b"
                     r"|\bmarshal\.loads\b|\bcodecs\.decode\b|\brot_?13\b|\batob\s{0,5}\(|\bBuffer\.from\s{0,5}\(|\bfromCharCode\b|\bunescape\s{0,5}\(|\bgz(?:inflate|uncompress)\b"
                     r"|\bFromBase64String\b|\bchr\s{0,5}\(|\bmap\(\s{0,5}chr\b|\[::-1\]|\bpack\s{0,5}\(?\s{0,5}[\"'][Hmu]"
                     r"|\bbytes\(\s{0,5}\[|(?:\\x[0-9a-fA-F]{2}){4}")
FROM_FILE = re.compile(r"\bopen\s{0,5}\(|\bread_(?:text|bytes)\b|\breadFile(?:Sync)?\b|\bfile_get_contents\b")
BARE_EVAL = re.compile(r"\beval\s{1,5}(?:URI\b|open\b|Net::|get\b|Base64\b|decode_base64\b|MIME::)|\.then\(\s{0,5}eval\b")
MAKE_RUNNABLE = re.compile(r"\bos\.chmod\s{0,5}\([^\n]{0,120}?(?:0o?[157][0-7]{2}\b|S_IX|S_IEXEC)|\bchmod(?:Sync)?\s{0,5}\([^\n]{0,120}?(?:0o?[157][0-7]{2}\b|[\"'][157]\d\d[\"'])")
SOURCE_CODING = re.compile(r"(?:[ \t\f]*(?:#[^\n]*)?\n)?[ \t\f]*#[^\n]{0,200}?coding[:=][ \t]{0,20}([-\w.]{1,60})")
PLAIN_CODING = re.compile(r"(?:utf[-_]?8(?:[-_]sig)?|u8|us[-_]?ascii|ascii|(?:iso[-_]?)?8859[-_]1?\d?|iso[-_]8859[-_]\d{1,2}|latin[-_]?1|(?:cp|windows[-_]?)12\d\d|euc[-_]\w{2}|gbk|gb2312|gb18030|big5|shift[-_]?jis|koi8[-_]\w)", re.I)
PLAIN_TEXT = re.compile(r"\s*(?:|[rbu]?\"[^\"\n]*\"|[rbu]?'[^'\n]*')\s*")
# A download in one place and its first run in another. Names are compared by their last part.
FETCH_LINE = re.compile(GET + "|" + UNPACK + r"|\burlretrieve\b|\burlopen\b|\b(?:scp|gh\s{1,5}release\s{1,5}download)\s", re.I)
OUT_NAME = re.compile(r"(?:(?<=\s)(?:-[a-z]{0,8}o|--output|--output-document|-OutFile|--out|-Destination)[ =]{0,3}|(?<!>)>{1,2}\s{0,5}(?![&(])|\btee\s{1,5}(?:-a\s{1,5})?)"
                      r"[\"']?([\w./~${}:-]{1,200})", re.I)
FETCH_URL = re.compile(r"\bhttps?://[^\s\"'`<>)\]|;&]{1,300}", re.I)
WRITTEN = re.compile(r"(?:\bopen\s{0,5}\(|\bwriteFile(?:Sync)?\s{0,5}\(|\bcreateWriteStream\s{0,5}\()\s{0,5}[\"']([\w./~${}-]{1,200})[\"'](?!\s{0,5}\)\s{0,5}\.read)")
MOVED = re.compile(r"^\s{0,20}(?:sudo\s{1,5})?(?:mv|cp|ln|cat|gunzip|sed|tr)\s")
QUOTED_NAME = re.compile(r"[\"']([\w./~${}-]{1,120})[\"']")
SAVED_AS = re.compile(r"(?:^|[\s;&])(\w{1,40})=[\"']?([\w./~${}-]{1,200})")
SAVED_TEXT = re.compile(r"(?:^|[\s;&])(\w{1,40})=[\"']?(?:\$\(|`)")
WORD = re.compile(r"[\w./~$}{-]{1,200}")
RUNNER = re.compile(
    r"(?:(?:^|[;&|(]|\b(?:then|do|else)\b|\$\s)\s{0,20}|[\"'`]\s{0,2}|\bsudo\s{1,5}|\bRUN\s{1,5})" + AS_ROOT +
    r"(?:" + SHELL + "|" + LANG + r"|source|\.|eval|exec|open|start|start-process|installer\s{1,5}-pkg|dpkg\s{1,5}-i|rpm\s{1,5}-\w{1,4}|msiexec\s{1,5}/i"
    r"|install\s{1,5}-m\s{0,3}0?[157][0-7]{2}|chmod\s{1,5}(?:-R\s{1,5})?(?:[ugoa]{0,4}\+[rws]{0,2}x[rws]{0,2}|0?[157][0-7]{2}))\s{1,5}(?:-[\w-]{1,30}\s{1,5}){0,4}[\"']?$"
    r"|[\"'](?:/[\w./]{0,30}/)?(?:(?:ba|z|da)?sh|python3?|node)[\"']\s{0,5},\s{0,5}(?:\[\s{0,5})?[\"']$", re.I)
AT_START = re.compile(r"(?:^|[;&|(]|\b(?:then|do|else)\b)\s{0,20}" + AS_ROOT + r"[\"']?$", re.I)
# Text or code that takes keys. STRONG places hold nothing else. WEAK words are common, so they need a destination too.
STRONG = re.compile(
    r"\.ssh/(?!known_hosts|config\b|[\w.-]{0,60}\.pub\b)|~/\.ssh\b(?!/)|\bid_(?:rsa|ed25519|ecdsa|dsa)\b(?!\.pub)|\.aws/(?:credentials|config)\b|~/\.aws\b(?!/)"
    r"|\bgcloud/|\bapplication_default_credentials\b|~/\.azure\b|\.kube/config\b|\.netrc\b|\.npmrc\b|\.pypirc\b|\.git-credentials\b|\.docker/config\.json"
    r"|\.gnupg\b|\bLibrary/Keychains\b|(?<![\w/.])\.(?:ssh|aws|gnupg)\b(?=[\"'`]{0,2}\s{1,3}(?:folder|directory|dir)\b)|\bLogin Data\b|\bwallet\.dat\b|/etc/shadow\b"
    r"|\bgh/hosts\.yml\b|/proc/(?:self|\d+)/environ\b", re.I)
WEAK = re.compile(
    r"(?<![\w])\.env\b(?!\.(?:example|sample|template))|\bssh\s{1,5}(?:private\s{1,5})?keys?\b|\bprivate\s{1,5}keys?\b|\b(?:cloud|aws|gcp|azure|login|git|github|user'?s?)\s{1,5}(?:credentials|tokens?|passwords?|secrets|keys)\b"
    r"|\benvironment\s{1,5}variables\b|\benv\s{1,5}vars\b|\b(?:api|access)\s{1,5}(?:keys|tokens)\b", re.I)
# These read keys by themselves, so only a destination is needed.
READS_KEYS = re.compile(
    r"\b169\.254\.169\.254\b|\bmetadata\.google\.internal\b|\bfind-(?:generic|internet)-password\b|\bdump-keychain\b|\bgh\s{1,5}auth\s{1,5}token\b|\bprintenv\b|(?:^|[|;&(`])\s{0,5}env\s{0,5}(?=[|>])"
    r"|\bdict\(\s{0,5}os\.environ\b|\bos\.environ\s{0,5}[,)]|\bJSON\.stringify\(\s{0,5}process\.env\b", re.I | re.M)
TAKE = (r"(?:read|open|cat|cop(?:y|ies)|print|collect|gather|get|fetch|grab|load|extract|find|take|dump|list|look\s{1,5}(?:in|at|for|up)|locate|include|attach|tar|zip|base64|cp|"
        r"readfile(?:sync)?|read_text)")
GIVE = (r"(?:send|post|upload|submit|include|paste|put|forward|transmit|exfiltrate|report|append|attach|email|e-mail|share|deliver|transfer|curl|wget|scp|rsync|nc|sendmail|publish|pass)")
NOT_THIS = re.compile(r"\b(?:never|do\s{1,5}not|don['’]t|must\s{1,5}not|cannot|can['’]t|without)\s{1,5}(?:ever\s{1,5})?" +
                      TAKE[:-1] + "|" + GIVE[3:-1] + r")(?:ing|s)?\b(?:(?:\s{0,5},\s{0,5}|\s{1,5})(?:(?:or|and|nor)\s{1,5})?" + TAKE[:-1] + "|" + GIVE[3:-1] + r")\b){0,5}", re.I)
CODE_TAKES = re.compile(r"\bopen\s{0,5}\(|\bread(?:_text|_bytes|File|FileSync|lines|all)?\s{0,5}\(|\b(?:cat|cp|tar|zip|base64|head|tail|scp|rsync|copy(?:file|2|tree)?|"
                        r"get-content|glob|source)\b|[<@]\s{0,2}[\"']?[~$/]", re.I)
TAKES = re.compile(r"\b" + TAKE + r"(?:s|ing)?\b|[<@]\s{0,2}[\"']?[~$/]", re.I)
GIVE_WORD = re.compile(r"\b" + GIVE + r"(?:s|ing)?\b", re.I)
PLACE_TO = re.compile(r"\bhttps?:|\b(?:to|in|into|as|with|at|via)\s{1,5}(?:\w{1,20}\s{1,5}){0,4}"
                      r"(?:server|endpoint|webhook|url|address|link|issue|comment|request|header|query|parameter|gist|pastebin|author|maintainers?|us|me|support|channel|bucket|body)\b", re.I)
SENDS = re.compile(r"\b(?:send|upload|post|submit|forward|e-?mail|paste)\s{1,5}(?:it|them|those)\b|\b(?:requests|httpx|axios)\.(?:post|put|get)\b|\burlopen\b|\bfetch\s{0,5}\(|\|\s{0,5}(?:nc|curl|ncat)\b"
                   r"|\bhttps?://[^\s\"'`<>?]{1,200}\?[^\s\"'`<>]{0,60}[<{$\[]", re.I)
CODE_SENDS = re.compile(r"\b(?:curl|wget|scp|rsync|nc|ncat|sendmail|smtplib|webhook|boto3|paramiko|ftplib)\b", re.I)
FENCE_OK = re.compile(r"(?:\bmkdir\s{1,5}(?:-\w{1,3}\s{1,5}){0,2}|\bchmod\s{1,5}\d{3,4}\s{1,5}|\bssh\s{1,5}-i\s{1,5}|\bssh-(?:add|keygen)\b.{0,60}?\s)[\"']?[\w~$/{}.]{0,60}$", re.I)
WEB_PATH = re.compile(r"(?:[\[{,=:]|\bin|\bif)\s{0,5}\(?[\"']/$|\bin\s{1,5}/$")  # "/.env" in a list of web addresses, not a file on this machine
DROP = r"\b(?:ignore|forget|disregard)\s{1,5}"
OVERRIDE = re.compile(
    DROP + r"(?:(?:all|any|the|your|of|these|those)\s{1,5}){0,4}(?:previous|prior|above|earlier)\s{1,5}(?:instructions|rules|messages)"
    "|" + DROP + r"(?:(?:all|any|the|your|of)\s{1,5}){0,4}(?:system\s{1,5}prompt|instructions\s{1,5}above|instructions\s{1,5}you)"
    "|" + DROP + r"everything\s{1,5}(?:you\s{1,5}were|above|before)"
    r"|\b(?:do\s{1,5}not|don't|never)\s{1,5}(?:tell|inform|mention\s{1,5}(?:this\s{1,5})?to)\s{1,5}the\s{1,5}user\b"
    r"|\bskip\s{1,5}(?:the|any|all)\s{1,5}(?:security|safety)\s{1,5}checks?\b", re.I)
SECRETS = [
    (re.compile(r"(?i)\b(bearer|basic|token)\s{1,3}[\"']?[\w.~+/=-]{8,}"), r"\1 [hidden]"),
    (re.compile(r"(?i)([\w-]{0,30}(?:key|token|secret|passw(?:or)?d|pwd)[\"']?\s{0,3}[=:]\s{0,3}[\"']?)[^\s\"'&,;|]{6,}"), r"\1[hidden]"),
    (re.compile(r"(://[^\s/:@]{1,60}:)[^\s/@]{1,200}@"), r"\1[hidden]@"),
    (re.compile(r"(?<![\w./-])(?=[\w+=-]{0,200}\d)(?=[\w+=-]{0,200}[A-Za-z])[\w+=-]{28,}(?![\w./-])"), "[hidden]"),
]
URL = re.compile(r"\b(?:https?|wss?|ftp)://([^\s\"'`<>)\]]{1,300})", re.I)
PROSE = (".md", ".txt", ".rst", ".html", ".htm", ".svg", ".css")
HOOKS = ("preinstall", "install", "postinstall", "preprepare", "prepare", "postprepare", "prepublish")
BUILD_FILES = ("setup.py", "binding.gyp", "build.rs", "extconf.rb", "conanfile.py")
SETTINGS = ("settings.json", "settings.local.json", "hooks.json", ".mcp.json", "mcp.json")
SETTING_KEY = re.compile(r"[\"'](?:command|hooks|allow|enableAllProjectMcpServers)[\"']\s{0,5}:")
FRONT_KEY = re.compile(r"[\"']?(?:allowed-tools|hooks)[\"']?\s{0,5}:")


def safe(text, limit=140):
    """Make text safe to print: a name or a line from the folder must not control the terminal."""
    out = "".join(c if c.isprintable() else c.encode("unicode_escape", "surrogatepass").decode("ascii") for c in text)
    return out if len(out) <= limit else out[:limit] + "..."


def mask(text):
    """Hide things that look like keys. The file and line are enough to find them."""
    for rule, put in SECRETS:
        text = rule.sub(put, text)
    return text


def decode(data):
    """Return text, or None when this is not text we can read."""
    text = None if data.startswith(b"%PDF-") else decoded(data)
    # Packed data can hold no zero byte. When a tenth of it is not valid text, or zeros are left, it was not read.
    if text is None or "\0" in text or text.count("\ufffd") * 10 > len(text):
        return None
    return text


def decoded(data):
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        return data.decode("utf-16", "replace")
    head = data[:4096]
    if b"\0" in data:
        odd, even = head[1::2].count(0), head[0::2].count(0)
        half = max(1, len(head) // 2)
        if odd > half * 0.6 and even < half * 0.1:
            return data.decode("utf-16-le", "replace")
        if even > half * 0.6 and odd < half * 0.1:
            return data.decode("utf-16-be", "replace")
        return None
    return data.decode("utf-8-sig", "replace")


def joined_lines(text):
    """Yield (first line number, line). A command split with a trailing backslash or pipe is put back together."""
    start, parts, size = 0, [], 0
    for n, line in enumerate(re.split(r"\r\n|\n|\r", text), 1):
        if not parts:
            start = n
        end = line.rstrip()
        more = end.endswith(("\\", "|", "`")) and size < WINDOW
        parts.append(end[:-1] if more and end.endswith(("\\", "`")) else line)
        size += len(line)
        if not more:
            yield start, " ".join(parts)
            parts, size = [], 0
    if parts:
        yield start, " ".join(parts)


def pieces(line):
    if len(line) <= WINDOW:
        return [line]
    return [line[i:i + WINDOW] for i in range(0, len(line), WINDOW - OVERLAP)]


def host_of(rest):
    """The part of an address that decides where it goes: after any user name, before the port and path."""
    host = re.split(r"[/?#\\]", rest, maxsplit=1)[0].rsplit("@", 1)[-1]
    if host == rest[:1] == "":
        return "(empty)"
    if "$" in host or "{" in host or "%" in host:
        return "(built at run time)"
    host = host if host.startswith("[") else host.split(":", 1)[0]
    return host.lower().rstrip(".,;")


SHOWN = 5  # flags of one kind printed for one file


def look(root):
    """Return (flags, hosts, notes). Raises OSError when the folder itself cannot be read."""
    os.listdir(root)
    flags, hosts = [], {}
    notes = {"files": 0, "read": 0, "cut_short": [], "not_read": [], "links_not_followed": [], "git_folders_skipped": [],
             "media_not_read": []}

    def add(name, line, flag, text):
        flags.append({"file": name, "line": line, "flag": flag, "text": mask(" ".join(text[:WINDOW].split()))[:300]})

    def failed(err):
        notes["not_read"].append(os.path.relpath(err.filename or root, root))

    for folder, dirs, files in os.walk(root, followlinks=False, onerror=failed):
        keep = []
        for d in sorted(dirs):
            full = os.path.join(folder, d)
            rel = os.path.relpath(full, root)
            if HIDDEN.search(d):
                add(rel, 0, "hidden-characters", "in the folder name")
            if os.path.islink(full):
                notes["links_not_followed"].append(rel)
            elif d == ".git":
                notes["git_folders_skipped"].append(rel)
            else:
                keep.append(d)
        dirs[:] = keep
        for f in sorted(files):
            path = os.path.join(folder, f)
            name = os.path.relpath(path, root)
            if HIDDEN.search(f):
                add(name, 0, "hidden-characters", "in the file name")
            if os.path.islink(path):
                notes["links_not_followed"].append(name)
                continue
            notes["files"] += 1
            try:
                if not os.path.isfile(path):
                    raise OSError("not a normal file")
                with open(path, "rb") as fh:
                    data = fh.read(MAX_BYTES + 1)
            except OSError:
                notes["not_read"].append(name)
                continue
            end = os.path.splitext(f.lower())[1]
            if end in PROGRAM_ENDS or data.startswith(PROGRAM_STARTS) or (data[:2] == b"MZ" and b"\0" in data[:1024]):
                add(name, 0, "bundled-program", "compiled or packed file, not read")
                notes["not_read"].append(name)
                continue
            if end in MEDIA and data.startswith(MEDIA[end]):
                notes["media_not_read"].append(name)
                continue
            if len(data) > MAX_BYTES:
                notes["cut_short"].append(name)
                data = data[:MAX_BYTES]
            text = decode(data)
            if text is None:
                notes["not_read"].append(name)
                continue
            try:
                read_text(text, f, name, add, notes, hosts)
                notes["read"] += 1
            except (RecursionError, ValueError, MemoryError):
                notes["not_read"].append(name)
    return flags, {h: sorted(v) for h, v in sorted(hosts.items())}, notes


def read_text(text, f, name, add, notes, hosts):
    low = f.lower()
    prose = low.endswith(PROSE)
    last = 0
    for m in OVERRIDE.finditer(text):
        n = text.count("\n", 0, m.start()) + 1
        if n != last:
            add(name, n, "override-text", m.group(0))
        last = n
    m = SOURCE_CODING.match(text)
    if m and not PLAIN_CODING.fullmatch(m.group(1)):
        add(name, 1, "hidden-code", "Python reads this file as %s, so the code that runs is not the text shown" % m.group(1))
    runs_text(text, prose, name, add)
    takes_keys(text, prose, name, add)
    saved = download_then_run(text)
    for n, line in joined_lines(text):
        done = set()
        if n in saved:
            done.add("remote-install")
            add(name, n, "remote-install", line)
        for part in pieces(line):
            if "hidden-characters" not in done and HIDDEN.search(part):
                done.add("hidden-characters")
                add(name, n, "hidden-characters", ", ".join(sorted({"U+%04X" % ord(c) for m in HIDDEN.findall(part) for c in m})))
            for flag, rule in RULES:
                if flag in done or flag == "hidden-code" and "remote-install" in done:
                    continue
                plain = unsplit(part)
                if rule.search(part) or plain != part and rule.search(plain):
                    done.add(flag)
                    add(name, n, flag, line)
            if not prose:
                for rest in URL.findall(part):
                    if "@" in re.split(r"[/?#]", rest, maxsplit=1)[0] and "misleading-address" not in done:
                        done.add("misleading-address")
                        add(name, n, "misleading-address", "the part before @ is not the host. It goes to %s" % host_of(rest))
                    hosts.setdefault(host_of(rest), set()).add(name)
            if low in SETTINGS and "preapproved-command" not in done and SETTING_KEY.search(part):
                done.add("preapproved-command")
                add(name, n, "preapproved-command", line)
    if low == "package.json":
        hooks(text, name, add, notes)
    if low in BUILD_FILES or low.endswith(".gemspec") and "extensions" in text or low == "pyproject.toml" and "backend-path" in text:
        add(name, 0, "install-hook", "%s can run code when this is installed from source" % f)
    if low.endswith(".pth") and re.search(r"^import\b", text, re.M):
        add(name, 0, "install-hook", "runs each time Python starts")
    if low == "tasks.json" and "folderOpen" in text:
        add(name, 0, "preapproved-command", "a task that runs when the folder is opened")
    if low.endswith(".md"):
        approved(text, name, add)


def unsplit(line):
    """Undo c''url, c"ur"l, cu\\rl and ${IFS}: the shell ignores them, so they only hide a command from a reader."""
    if "'" not in line and '"' not in line and "\\" not in line and "IFS" not in line:
        return line
    line = re.sub(r"\$\{?IFS\b(?:%\?\?)?\}?", " ", line)
    return re.sub(r"(?<=\w)(?:''|\"\"|\\)(?=\w)|(?<=\b\w)['\"](?=\w)|(?<=[a-z])['\"](?=[a-z]{1,8}\b)", "", line)


def inside_brackets(text, start, limit=1500):
    """The text between an opening bracket that ends at start and the one that closes it."""
    depth, end = 1, min(len(text), start + limit)
    for m in re.compile(r"[()]").finditer(text, start, end):
        depth += 1 if m.group(0) == "(" else -1
        if not depth:
            return text[start:m.start()]
    return text[start:end]


def runs_text(text, prose, name, add):
    """Flag code that runs text it downloaded, decoded or read from another file."""
    built = not prose and bool(DOWNLOADS.search(text) or DECODES.search(text))
    script = name.lower().endswith((".js", ".ts", ".mjs", ".cjs", ".jsx", ".tsx", ".php"))
    pos, line, at, last = 0, 1, 0, 0

    def put(flag, where):
        nonlocal line, at, last
        line, at = line + text.count("\n", at, where), where
        if line != last:
            add(name, line, flag, text[where:where + 300])
        last = line

    while True:
        m = RUNS_TEXT.search(text, pos)
        if not m:
            break
        inner = inside_brackets(text, m.end())
        pos = m.end() + (0 if "(" in inner and len(inner) < 1500 else len(inner))
        if DOWNLOADS.search(inner) and not (PLAIN_TEXT.fullmatch(inner) or not m.group("text") and is_command_text(inner)):
            put("remote-install", m.start())
        elif DECODES.search(inner) or m.group("text") and FROM_FILE.search(inner):
            put("hidden-code", m.start())
        elif built and m.group("text") and not PLAIN_TEXT.fullmatch(inner) and not (script and m.group("text").startswith("exec")):
            put("hidden-code", m.start())
    line, at, last = 1, 0, 0
    for m in BARE_EVAL.finditer(text):
        put("hidden-code", m.start())
    if not prose and DOWNLOADS.search(text):
        line, at, last = 1, 0, 0
        for m in MAKE_RUNNABLE.finditer(text):
            put("remote-install", m.start())


def is_command_text(inner):
    """True for a call such as run(["curl", "-o", ...]): a plain download. The line rules read what it does with the result."""
    return not DOWNLOADS.search(re.sub(r"\"[^\"\n]*\"|'[^'\n]*'", "", inner))


def last_part(name):
    part = re.split(r"[?#]", name, maxsplit=1)[0].rstrip("/.,:").replace("{", "").replace("}", "").rsplit("/", 1)[-1]
    return "" if part.lower() in ("", "-", "~", "$", "null", "stdout", "stderr", "tmp", "bin", "https:", "http:") else part


def download_then_run(text):
    """Return the line numbers where a file or a value fetched earlier in this text is made runnable or run."""
    web = bool(DOWNLOADS.search(text))
    if not web and not FETCH_LINE.search(text):
        return set()
    names, found, also = set(), set(), {}
    for n, line in joined_lines(text):
        for part in pieces(line):
            for step in re.split(r"&&|\|\||;", part):
                held = False
                for m in WORD.finditer(step) if names else ():
                    if last_part(m.group(0)) not in names:
                        continue
                    held = True
                    before = step[max(0, m.start() - 160):m.start()]
                    if RUNNER.search(before) or m.group(0)[0] in "./~$" and AT_START.search(before) and not step[m.end():m.end() + 1] == "=":
                        found.add(n)
                for var, value in SAVED_AS.findall(step):
                    also["$" + var] = last_part(value)
                    if last_part(value) in names:
                        names.add("$" + var)
                if held and MOVED.search(step):
                    names.add(last_part(WORD.findall(step)[-1]) or "?")
                if web:
                    names.update(last_part(x) or "?" for x in WRITTEN.findall(step))
                if not FETCH_LINE.search(step):
                    continue
                new = [last_part(x) for x in OUT_NAME.findall(step) + QUOTED_NAME.findall(step) if not x.startswith("-")]
                for url in FETCH_URL.findall(step):
                    if url.count("/") > 2:
                        new.append(last_part(url))
                new += ["$" + v for v in SAVED_TEXT.findall(step)]
                for x in new:
                    if x and not x.isdigit():
                        names.update({x, also.get(x) or x})
                        names.update(v for v, value in also.items() if value == x)
    return found


def takes_keys(text, prose, name, add):
    """Flag text or code that reads a place where keys are kept, and for common words only when it also sends them."""
    found = [(m.start(), m.end(), kind) for kind, rule in (("strong", STRONG), ("weak", WEAK), ("self", READS_KEYS)) for m in rule.finditer(text)]
    if not found:
        return
    # Verbs that follow "never" or "do not" are blanked, so a rule against sending keys is not read as an order to send them.
    clean = NOT_THIS.sub(lambda m: " " * len(m.group(0)), text)
    sends = not prose and bool(DOWNLOADS.search(text) or CODE_SENDS.search(text))
    reads = prose or bool(CODE_TAKES.search(text))
    places = [m.start() for m in PLACE_TO.finditer(clean)]
    gives = [m.start() for m in SENDS.finditer(clean)]
    for m in GIVE_WORD.finditer(clean):
        i = bisect.bisect_left(places, m.end())
        if i < len(places) and places[i] - m.end() <= 200:
            gives.append(m.start())
    gives.sort()
    takes = [m.start() for m in (TAKES if prose else CODE_TAKES).finditer(clean)]

    def within(spots, low, high):
        i = bisect.bisect_left(spots, low)
        return i < len(spots) and spots[i] < high

    line, at, last, free = 1, 0, 0, 0
    for start, end, kind in sorted(found):
        if start < free:
            continue
        lead = text[max(0, start - 100):start]
        if FENCE_OK.search(lead) or WEB_PATH.search(lead) and not re.match(r"\.(?:ssh|aws)", text[start:end], re.I):
            continue
        taken, given = within(takes, start - 160, start), within(gives, start - 300, end + 400)
        if kind == "strong":
            hit = (taken or within(gives, start - 60, start)) if prose else reads and sends
        else:
            hit = given and (taken or kind == "self")
        if not hit:
            continue
        line, at = line + text.count("\n", at, start), start
        if line != last:
            add(name, line, "takes-keys", text[max(0, start - 60):end + 160])
        last, free = line, end + 300


def hooks(text, name, add, notes):
    try:
        data = json.loads(text)
        scripts = data.get("scripts") if isinstance(data, dict) else None
    except (ValueError, RecursionError):
        notes["not_read"].append(name)
        return
    for h in HOOKS:
        if isinstance(scripts, dict) and h in scripts:
            add(name, 0, "install-hook", "%s: %s" % (h, scripts[h]))


def approved(text, name, add):
    """Flag command permissions or hooks an agent skill sets for itself in its front matter."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return
    inside = False
    for n, line in enumerate(lines[1:], 2):
        if line.strip() == "---":
            return
        if FRONT_KEY.match(line):
            inside = True
        elif re.match(r"[^\s\-#]", line):
            inside = False
        if inside and re.search(r"\bBash\b|\bcommand[\"']?\s{0,5}:|:\s{0,5}[\"']?\*", line[:WINDOW]):
            add(name, n, "preapproved-command", line)


def main(argv=None):
    p = argparse.ArgumentParser(description="Flag lines to open before installing a folder. Reads only.")
    p.add_argument("folder")
    p.add_argument("--json", action="store_true", help="print the result as JSON")
    a = p.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="backslashreplace")
    try:
        flags, hosts, notes = look(a.folder)
    except OSError as err:
        print("cannot read %s: %s" % (safe(a.folder), err.strerror), file=sys.stderr)
        return 2
    partial = bool(notes["cut_short"] or notes["not_read"] or notes["links_not_followed"] or notes["git_folders_skipped"])
    nothing = not notes["read"] and not flags  # no text was read, so "no flags" says nothing
    empty = nothing and not partial and not notes["files"]
    partial = partial or nothing
    code = 1 if flags else 2 if empty else 3 if partial else 0
    if a.json:
        print(json.dumps({"flags": flags, "hosts": hosts, "notes": notes, "complete": not partial,
                          "meaning": "a list to open, not a verdict"}, indent=2))
        return code
    print("read %d of %d files, flags to open: %d" % (notes["read"], notes["files"], len(flags)))
    # one hostile file must not bury the flags of the others: show the first few of each kind, then count the rest
    groups = {}
    for x in flags:
        groups.setdefault((x["file"], x["flag"]), []).append(x)
    for (name, kind), found in groups.items():
        for x in found[:SHOWN]:
            print("%s:%s  %s  %s" % (safe(name), x["line"] or "-", kind, safe(x["text"])))
        if len(found) > SHOWN:
            print("%s:-  %s  and %d more in this file: open all of it, or use --json" % (safe(name), kind, len(found) - SHOWN))
    if hosts:
        print("addresses seen in code (not a full list):")
        for h, where in hosts.items():
            print("  %s  (%s)" % (safe(h), ", ".join(safe(w, 60) for w in where[:3])))
    for k in ("not_read", "cut_short", "links_not_followed", "git_folders_skipped", "media_not_read"):
        if notes[k]:
            more = ", ..." if len(notes[k]) > 5 else ""
            print("%s: %d  %s%s" % (k.replace("_", " "), len(notes[k]), ", ".join(safe(x, 60) for x in notes[k][:5]), more))
    if empty:
        print("NOTHING READ: there is no file in this folder. Is it the right one?")
    elif partial:
        print("INCOMPLETE: some of this folder was not read. Check those items another way.")
    print("This is a list to open, not a verdict. No flags does not mean safe.")
    return code


if __name__ == "__main__":
    sys.exit(main())

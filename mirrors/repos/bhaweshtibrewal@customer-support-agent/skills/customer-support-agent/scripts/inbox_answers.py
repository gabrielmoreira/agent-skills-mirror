#!/usr/bin/env python3
"""Read an exported mailbox and find: who still waits for you and which answers you type again and again. Also where two
customers got different numbers for the same question.

    python3 inbox_answers.py inbox.mbox --me ADDRESS[,SECOND] --sent sent.mbox     the inbox and the folder of sent mail
    python3 inbox_answers.py takeout.mbox --me ADDRESS --save answers-draft.md     one export by Google Takeout, with its labels
    python3 inbox_answers.py --text replies.txt                    only your replies, pasted, with a line --- between them

  --days N   how far back to look, counted from the newest mail in the file (default 90)
  --times N  an answer counts as repeated from N conversations on (default 3)

Export with sent AND received mail: Gmail with Google Takeout, Apple Mail with Mailbox > Export Mailbox, Thunderbird's own files.
It only reads. No network. Senders, long numbers and mail addresses are masked in what it prints and saves. Names inside your
sentences are not: read the draft before you share it. A link (https://, www. or a.b/) is cut at its first ? # ; or &, because what
follows can be private. A part of its path with 24 or more letters and digits mixed is shown as "...". A shorter secret in the path stays.

Whose mail is it? Anybody can write your address into From. A mail counts as yours only when it stands in a file you name with --sent, or
in an export in which EVERY mail has the marks of Google Takeout (its first line, X-GM-THRID, labels) and this one has the label Sent
and not Spam. A file name proves nothing. All others with your address are listed: "says it is from you, look". A file you name with
--sent is believed, so name only the folder of sent mail. The label is the weaker proof: a mail can carry the first line and the label of
another one in its own text, and this script cannot tell whether your export marks such lines. --sent is the sure way. No answer counts before you have changed "Approved" to yes.

The same mail twice (same Message-ID, sender and words) is read once. A mail dated later than tomorrow counts as one without a date.
It does not see: chat, phone, attachments or whether an answer was right. Nor a reply sent from an address you did not name.
Exit 0: read. Exit 1: somebody waits, numbers differ, a mail could not be read or only says it is from you. Exit 2: nothing was read.
"""
import argparse
import collections
import datetime
import email.errors
import email.header
import email.utils
import hashlib
import html
import mailbox
import os
import re
import sys
import unicodedata

MAIL = re.compile(r"[\w.+-]{1,64}(?:@|%40)[\w-]{1,63}(?:\.[\w-]{1,63})+")
# Where a link begins: https://, www. or a.b/
START = re.compile(r"[a-z][a-z0-9+.-]{0,15}://|www\.(?=\S)|(?<![\w.-])[\w-]+(?:\.[\w-]+)+[/?#](?=\S)", re.I)
LINK = re.compile(rf"(?:{START.pattern})[^\s<>\")\]]*", re.I)
SIGNS = re.compile(r"[\w.~:/?#\[\]@!$&'()*+,;=%-]{16,}", re.A)  # 16 or more signs that can stand in a link
LONG = re.compile(r"\+?\d[\d ()/-]{5,}\d")
NUM = re.compile(r"\d+(?:[.,]\d+)*")
FROM_LINE = re.compile(r"\s*(?:From|Von|De|Da|Van|Od|Fra|Från)\s*:\s")
TAKEOUT = [re.compile(rb"From \d{5,20}@xxx "), re.compile(rb"(?i)x-gm-thrid:\s*\d"), re.compile(rb"(?i)x-gmail-labels:")]  # how each mail begins there
# What Gmail calls sent mail and spam, in lower case
SENT = set("sent|sent mail|sent messages|sent items|gesendet|gesendete objekte|gesendete elemente|gesendete nachrichten|envoyés|messages envoyés|éléments envoyés|enviados|"
           "elementos enviados|mensajes enviados|correo enviado|mensagens enviadas|itens enviados|e-mails enviados|inviati|inviata|posta inviata|messaggi inviati|elementi inviati|"
           "verzonden|verzonden items|verzonden berichten|skickat|skickade|skickade objekt|sendt|sendte|sendte elementer|sendt post|lähetetyt|wysłane|elementy wysłane|odeslané|"
           "odeslaná pošta|odoslané|elküldött|elküldött elemek|trimise|gönderilmiş postalar|gönderilmiş öğeler|gönderilenler|отправленные|надіслані|"
           "送信済み|送信済みメール|送信済みアイテム|보낸편지함|보낸 편지함|已发送|已发送邮件|寄件備份|寄件备份".split("|"))
SPAM = set("spam|junk|junk e-mail|junk email|bulk mail|spamverdacht|unerwünschte werbung|correo no deseado|courrier indésirable|indésirables|posta indesiderata|lixo eletrónico|"
           "ongewenste e-mail|skräppost|søppelpost|спам|迷惑メール|垃圾邮件|垃圾郵件|스팸함".split("|"))
UTC = datetime.timezone.utc


def die(text):
    print("inbox_answers: " + text, file=sys.stderr)
    raise SystemExit(2)


def clean(text):
    """One line without hidden characters or terminal codes, so a stranger's subject cannot write lines of this report."""
    return "".join(c for c in " ".join(text.split()) if c.isprintable())


def decoded(value):
    value = str(value or "")[:5000]
    try:
        return str(email.header.make_header(email.header.decode_header(value)))
    except (ValueError, LookupError, email.errors.MessageError):
        return value


def plain(value):
    return clean(decoded(value))


def cut_links(text):
    """Each link without what stands behind its first ? # ; or &, without a password before its @ and without a long random part of its
    path: that can open somebody's account. A link goes on to the next space, so nothing behind a bracket or a quote mark in it stays.
    Broken over two lines after such a cut, the next word goes too when it is 16 or more signs of a link. So does one with a = in it."""
    text = "".join(c for c in text if c.isprintable() or c.isspace())
    out, before = [], ""  # before: "cut" or "link" while nothing but the end of the line came since
    for word in re.split(r"(\s+)", text):
        if not word.strip():
            before = before if word.count("\n") == 1 else ""
            out.append(word)
            continue
        if before and not re.match(r"(?i)https?://|www\.", word) and ("=" in word or before == "cut" and SIGNS.fullmatch(word)):
            continue
        m = START.search(word)
        at = m.start() if m else 0 if "=" in "".join(re.split(r"[?#;&]", word, maxsplit=1)[1:]) else None
        before = ""
        if at is not None:
            whole = re.sub(r"://[^/?#\s]*@", "://", word[at:])
            link, *rest = re.split(r"[?#;&]", whole, maxsplit=1)
            before = "cut" if rest else "link"
            if rest and re.search(r"\w", rest[0]):
                whole = link + (whole[-1] if whole[-1] in ".!" else "")  # the end of the sentence stays
            word = word[:at] + re.sub(r"(?<=/)[^/]+", random_part, whole)
        out.append(word)
    return "".join(out)


def link_only(text):
    """Without the end of the sentence. The "..." of random_part stays."""
    bare = text.rstrip(".,;?!")
    return bare + "..." if bare.endswith("/") and text.startswith(bare + "...") else bare


def random_part(m):
    """"..." for a part of a path with 24 or more letters and digits when they stand mixed. "cancel-your-plan-in-2027" is readable and stays."""
    pieces = re.split(r"%[0-9A-Fa-f]{2}|[\W_]+", m[0])
    mixed = any(re.search(r"\d", x) and re.search(r"[^\W\d_]", x) for x in pieces)
    return "..." + m[0][len(m[0].rstrip(".,!?:)>\"']")):] if mixed and sum(map(len, pieces)) >= 24 else m[0]


def mask(text):
    return LONG.sub("[number]", MAIL.sub("[address]", clean(cut_links(text))))


def quote_head(line):
    """Does the quoted mail begin here? -- Original message --, a long ____ or From: ..."""
    mark = line.strip()
    return (len(mark) > 3 and mark.startswith("--") and mark.endswith("--")) or (len(mark) > 7 and not mark.strip("_")) or bool(FROM_LINE.match(line))


def without_blocks(text, names):
    """The page without comments and without these elements. It is read once from start to end, so a page full of
    openings that never end costs no extra time. One without an end stays in."""
    out, at, endless = [], 0, set()
    for m in re.finditer(rf"(?i)<({names})\b|<!--", text):
        kind = (m.group(1) or "").lower()
        if m.start() < at or kind in endless:
            continue
        end = re.compile(rf"(?i)</{kind}\s*>" if kind else "-->").search(text, m.end())
        if end:
            out += [text[at:m.start()], " "]
            at = end.end()
        else:
            endless.add(kind)
    return "".join(out) + text[at:]


def replace_tags(pattern, new, text):
    """re.sub for tags. Nothing after the last > can be a tag, so that part is not searched."""
    end = text.rfind(">") + 1
    return re.sub(pattern, new, text[:end]) + text[end:]


def body(msg):
    best = ""
    for part in msg.walk():
        if part.is_multipart() or part.get_filename():
            continue
        kind = part.get_content_type()
        if kind not in ("text/plain", "text/html"):
            continue
        raw = part.get_payload(decode=True) or b""
        try:
            text = raw.decode(part.get_content_charset() or "utf-8", "replace")
        except (LookupError, ValueError):
            text = raw.decode("utf-8", "replace")
        if kind == "text/plain" and text.strip():
            return text
        text = without_blocks(text, "style|script|blockquote")
        best = best or html.unescape(replace_tags(r"<[^>]+>", " ", replace_tags(r"(?i)<(br|/p|/div|/li)[^>]*>", "\n", text)))
    return best


def own_words(text):
    """The part this person typed: everything before the quoted mail and the signature mark."""
    keep = []
    for line in text.replace("\r", "").split("\n"):
        if line.startswith(">") or quote_head(line):
            while keep and (not keep[-1].strip() or keep[-1].rstrip().endswith(":")):  # "On Monday Anna wrote:"
                keep.pop()
            break
        if line.rstrip() == "--":
            break
        keep.append(line)
    return "\n".join(keep)


def sentences(text):
    """Sentences as they were typed. A greeting line is left out: it holds the name."""
    joined = []
    for block in re.split(r"\n\s*\n", cut_links(text)):
        lines = [x.strip() for x in block.split("\n") if x.strip()]
        if lines and len(lines[0].split()) <= 4 and lines[0][-1] in ",!:" and not LINK.search(lines[0]):
            lines = lines[1:]
        joined += [re.sub(r"^\W*[-*•]\s+", "", s) for s in re.split(r"(?<=[.!?])(?<!/\.\.\.)\s+|(?<=[。！？।])", " ".join(lines))]
    return [s.strip() for s in joined if len(s.split()) >= 5 or (len(s) >= 12 and len(s.split()) <= 2 and not s.isascii())]


def bag(sentence):
    text = NUM.sub("#", LINK.sub("", sentence.lower()))
    found = re.findall(r"[^\W\d_]+|#", text)
    if len(found) <= 2:  # a script without spaces: compare letter pairs
        text = "".join(found)
        return frozenset(text[i:i + 2] for i in range(len(text) - 1))
    return frozenset(found)


def numbers(sentence):
    return tuple(n for n in NUM.findall(LONG.sub("", LINK.sub("", MAIL.sub("", sentence)))) if sum(c.isdigit() for c in n) <= 7)


def groups(mails):
    """Sentences with (nearly) the same words, over all replies: list of {bag, uses: [(conversation, day, sentence)]}."""
    out, index = [], collections.defaultdict(set)
    common = collections.Counter(w for m in mails for s in m["say"] for w in bag(s))
    for m in mails:
        for s in m["say"]:
            b = bag(s)
            if not b:
                continue
            rare = sorted(b, key=lambda w: (common[w], w))[:max(3, len(b) // 3)]
            best, score = None, 0.7
            for i in {i for w in rare for i in index[w]}:
                like = len(b & out[i]["bag"]) / len(b | out[i]["bag"])
                if like >= score:
                    best, score = i, like
            if best is None:
                best = len(out)
                out.append({"bag": b, "uses": []})
                for w in b:
                    index[w].add(best)
            out[best]["uses"].append((m["thread"], m["day"], s))
    return out


def answers(mails, times):
    """Repeated sentences, put together when they come in the same mails."""
    every = len({m["thread"] for m in mails})
    kept = []
    for g in groups(mails):
        where = {t for t, _, _ in g["uses"]}
        if len(where) >= times and not (every >= 6 and len(where) > 0.6 * every):  # in most mails: a signature
            kept.append({"where": where, "lines": [g]})
    kept.sort(key=lambda k: -len(k["where"]))
    done = []
    for k in kept:
        for d in done:
            if len(k["where"] & d["where"]) / len(k["where"] | d["where"]) >= 0.5:
                d["lines"] += k["lines"]
                break
        else:
            done.append(k)
    return done


def plain_name(name):
    return re.sub(r"\s*(?:-\d+|\(\d+\))$", "", unicodedata.normalize("NFC", name).strip().lower())


def from_takeout(path):
    """Does EVERY mail in this file begin as Google Takeout writes it? The sender cannot write above its own first line. And: are there labels?"""
    good, labels, want = True, False, []
    with open(path, "rb") as handle:
        for line in handle:
            if line.startswith(b"From "):  # where the reader of mailboxes cuts, too
                good, want = good and not want, TAKEOUT[:]
            if want:
                good = bool(want.pop(0).match(line)) and good
            labels = labels or bool(TAKEOUT[2].match(line))
    return good and not want, labels


def read_one(msg, me, sent, takeout):
    """The mail as we need it. "why": it is left out as automatic or undated. "look": it says it is from me and nothing shows it."""
    head = lambda name: str(msg.get(name) or "")[:100_000]  # noqa: E731
    sender = email.utils.parseaddr(plain(msg.get("From")))[1].lower()
    labels = {plain_name(x) for x in plain(msg.get("X-Gmail-Labels")).split(",")} if takeout else set()
    spam = bool(labels & SPAM)
    mine = sender in me and (sent or bool(labels & SENT)) and not spam
    auto = (head("Auto-Submitted") or "no").lower() != "no" or head("List-Unsubscribe") or \
        head("Precedence").lower() in ("bulk", "list", "junk") or re.search(r"no-?reply|donotreply|mailer-daemon", sender)
    try:
        when = email.utils.parsedate_to_datetime(head("Date"))
        when = when.replace(tzinfo=UTC) if when.tzinfo is None else when.astimezone(UTC)
        if when > datetime.datetime.now(UTC) + datetime.timedelta(days=1):  # one such mail would push all others out of the last 90 days
            when = None
    except (TypeError, ValueError, IndexError, OverflowError):
        when = None
    text, ident = body(msg), head("Message-ID").strip()
    links = re.findall(r"<[^<>]+>", head("References") + " " + head("In-Reply-To"))
    return {"id": ident, "key": (ident, sender, hashlib.sha256(" ".join(text.split()).encode("utf-8", "replace")).digest()), "mine": mine, "look": sender in me and not mine, "spam": spam,
            "who": sender, "when": when, "day": when.date().isoformat() if when else "no good date", "why": "automatic" if auto and sender not in me else "" if when else "undated",
            "up": links, "google": head("X-GM-THRID"), "by_label": mine and not sent, "subject": clean(cut_links(decoded(msg.get("Subject")))), "text": own_words(text)}


def read_boxes(paths, sent, me, days):
    found, count = [], collections.Counter()
    named = {os.path.realpath(p) for p in sent}
    for path, is_sent in [(p, True) for p in sent] + [(p, False) for p in paths if os.path.realpath(p) not in named]:
        name = clean(os.path.basename(os.path.abspath(path)))
        if os.path.isdir(path) and os.path.isfile(os.path.join(path, "mbox")):
            path = os.path.join(path, "mbox")  # what Apple Mail exports
        if not os.path.isfile(path):
            die(f"no such file: {path}")
        with open(path, "rb") as handle:
            if handle.read(5) != b"From ":
                die(f"{path} is not a mailbox in mbox format (its first line must start with 'From ')")
        takeout, labels = from_takeout(path)
        if labels and not takeout and not is_sent:
            print(f"LABELS NOT USED in {name}: not every mail in it has the marks of Google Takeout, so a label proves nothing. Export the folder of sent mail and name it with --sent.")
        box, others = mailbox.mbox(path, create=False), 0
        for key in box.iterkeys():
            try:
                m = read_one(box[key], me, is_sent, takeout)
            except Exception:  # noqa: BLE001 - one broken mail must not hide all the others. It is counted
                count["broken"] += 1
                continue
            others += bool(m["who"]) and m["who"] not in me
            found.append(m)
        box.close()
        if is_sent and others:
            die(f"{name} is named with --sent, but {others} mails in it come from another address. Is it yours? Add it to --me. If not, this is not the folder of sent mail. Nothing was read")
    if count["broken"]:
        print(f"NOT READ: {count['broken']} broken mails. Look at them yourself.")
    found.sort(key=lambda m: not m["mine"])  # what is proven to be mine first: a copy of it is the double
    seen, mails, looks = set(), [], []
    for m in found:
        if m["id"] and m["key"] in seen:
            count["double"] += 1
            continue
        seen.add(m["key"])
        if m["look"]:
            looks.append(m)
        elif m["why"]:
            count[m["why"]] += 1
        else:
            mails.append(m)
    if not mails and not looks:
        die(f"no mail of a person was found ({count['automatic']} automatic ones, {count['undated']} without a readable date)")
    newest = max((m["when"] for m in mails), default=None)
    parent = {}

    def root(x):
        while parent.setdefault(x, x) != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for n, m in enumerate(mails):
        m["key"] = m["id"] or f"no-id-{n}"
        for other in m["up"] + ([m["google"]] if m["google"] else []):
            parent[root(m["key"])] = root(other)
    for m in mails:
        m["thread"] = root(m["key"])
        m["say"] = sentences(m["text"])
    mails.sort(key=lambda m: m["when"])
    return [m for m in mails if (newest - m["when"]).days <= days], newest, count, looks


def show_looks(looks, most):
    """All of them, with a bad date or an old one too. Only when no mail is proven to be mine a few are enough."""
    print(f"\nSAYS IT IS FROM YOU, LOOK: {len(looks)}. Nothing shows that your account sent it, so no answer is taken from it.")
    looks = sorted(looks, key=lambda m: (m["when"] is None, m["day"]), reverse=True)
    for m in looks[:most]:
        print(f"  {m['day']}  \"{mask(m['subject'])[:60]}\"" + ("  (in Spam)" if m["spam"] else ""))
    if most and len(looks) > most:
        print(f"  and {len(looks) - most} more")
    print("  Are they yours? Export the folder of sent mail too and name its file with --sent. Not yours: somebody uses your address.")


def hide(address):
    name, _, home = address.partition("@")
    return f"{name[:1]}***@{home}" if home else "unknown"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("boxes", nargs="*")
    ap.add_argument("--me", default="")
    ap.add_argument("--sent", action="append", default=[])
    ap.add_argument("--text")
    ap.add_argument("--days", type=int, default=90)
    ap.add_argument("--times", type=int, default=3)
    ap.add_argument("--save")
    args = ap.parse_args(argv)
    if args.save and os.path.exists(args.save):
        die(f"{args.save} exists already. Give another name, nothing is overwritten")
    if args.times < 2 or args.days < 1:
        die("--times must be 2 or more and --days 1 or more")
    trouble = False
    if args.text:
        try:
            with open(args.text, encoding="utf-8-sig") as handle:
                parts = [p for p in re.split(r"(?m)^\s*-{3,}\s*$", handle.read()) if p.strip()]
        except (OSError, UnicodeDecodeError) as err:
            die(f"{args.text} could not be read: {type(err).__name__}")
        if len(parts) < 2:
            die("fewer than 2 replies found. Put a line with --- between them")
        mine = [{"thread": i, "day": "", "say": sentences(own_words(p))} for i, p in enumerate(parts)]
        print(f"{len(mine)} pasted replies read. Who waits cannot be seen from replies alone.")
    else:
        me = {a.strip().lower() for a in args.me.split(",") if a.strip()}
        if not args.boxes + args.sent or not me:
            die("give the mailbox file and your own address with --me")
        mails, newest, count, looks = read_boxes(args.boxes, args.sent, me, args.days)
        mine = [m for m in mails if m["mine"]]
        print(f"{len(mails)} mails of people in {args.days} days" + (f" up to {newest.date()}" if newest else "") + f": {len(mine)} from you. "
              f"Left out: {count['automatic']} automatic, {count['undated']} without a date, {count['double']} doubles.")
        label_only = sum(m["by_label"] for m in mine)
        if label_only:
            print(f"BY LABEL ONLY: {label_only} of them. A forged mail can hide in the text of another one and look like this. Check each answer before you approve it, "
                  "or name your folder of sent mail with --sent.")
        if looks:
            show_looks(looks, None if mine else 20)
        if looks and not mine:
            print("\nNo mail is proven to be yours, so who waits and what you answer cannot be told. Export the folder of sent mail and name it with --sent.")
            return 1
        if not mine:
            die("none of these mails is from you. Check --me, or export the sent mail too and name it with --sent")
        talks = collections.defaultdict(list)
        for m in mails:
            talks[m["thread"]].append(m)
        waiting, took = [], []
        for talk in talks.values():
            asked = None
            for m in talk:
                if m["mine"]:
                    if asked:
                        took.append((m["when"] - asked["when"]).total_seconds() / 3600)
                    asked = None
                else:
                    asked = asked or m
            if asked:
                waiting.append((asked, any(m["mine"] for m in talk)))
        waiting.sort(key=lambda w: w[0]["when"])
        if took:
            took.sort()
            print(f"You answered {len(took)} times: half of them within {took[len(took) // 2]:.0f} hours, the slowest after {took[-1] / 24:.1f} days.")
        print(f"\nNO ANSWER YET: {len(waiting)}")
        for m, known in waiting:
            print(f"  {(newest - m['when']).days:>3} days  {m['day']}  {hide(m['who'])}  \"{mask(m['subject'])[:60]}\"" + ("  (you wrote before)" if known else ""))
        trouble = bool(waiting or looks or count["broken"])
    found = answers(mine, args.times)
    print(f"\nANSWERS YOU TYPED {args.times} TIMES OR MORE: {len(found)}")
    draft, differ = [], []
    for n, a in enumerate(found, 1):
        lines, links = [], collections.Counter()
        for g in a["lines"]:
            uses = sorted(g["uses"], key=lambda u: u[1])
            lines.append(mask(uses[-1][2]))
            links.update(link_only(mask(x)) for _, _, s in uses for x in LINK.findall(s))
            sets = collections.defaultdict(list)
            for t, day, s in uses:
                sets[numbers(s)].append((t, day))
            if len(sets) > 1:
                differ.append((n, mask(uses[-1][2]), sets))
        link = links.most_common(1)[0][0] if links else "none in these replies"
        print(f"\n  {n}. in {len(a['where'])} conversations. Newest wording:\n     " + "\n     ".join(lines))
        draft.append(f"## {n}. <the question, in the customer's words>\n\nAnswer: {' '.join(lines)}\nLink: {link}\nTimes asked: {len(a['where'])}\nApproved: no\nNever say: <what you must not promise here>\n")
    print(f"\nSAME ANSWER, DIFFERENT NUMBERS: {len(differ)}")
    for n, line, sets in differ:
        print(f"  answer {n}: \"{line[:110]}\"")
        for nums, uses in sorted(sets.items(), key=lambda s: -len(s[1])):
            span = sorted({d for _, d in uses if d})
            print(f"     {', '.join(nums) or 'no number'}: in {len({t for t, _ in uses})}" + (f", last on {span[-1]}" if span else ""))
    if args.save and draft:
        with open(args.save, "x", encoding="utf-8") as handle:
            handle.write("# Answer bank, draft\n\nMade from your own sent replies. Check each one, then change Approved to yes.\n\n" + "\n".join(draft))
        print(f"\nDraft saved: {args.save}")
    return 1 if trouble or differ else 0


if __name__ == "__main__":
    sys.exit(main())

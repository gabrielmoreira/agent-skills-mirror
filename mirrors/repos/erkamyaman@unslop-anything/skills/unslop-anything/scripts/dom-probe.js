"use strict";
/* DOM probe for unslop-anything. One pass over a rendered page, one JSON result.
   Browser: window.unslopProbe(options). Node with a DOM: module.exports is the same function.
   options: root   CSS selector to measure (default: the open dialog, else the body)
            vocab  project words that should not appear in product copy (strings)
            minTarget  smallest pointer target in px (default 24)
   It reads the page and changes nothing. A hit is a lead: confirm it on the screen. */
(function (g) {
    var CONTROLS = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[tabindex]:not([tabindex='-1'])";
    var SEMANTIC = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION)$/;
    var VOCAB = /\bQ-\d+\b|\bTBD\b|lorem ipsum|\bassumption\b|\bmock-?up\b/i;
    // a note is written TODO; "todo" is a word in any task app
    var NOTE = /\bTODO\b/;
    // the browser writes these on a submit or reset input that has no value attribute
    var DEFAULT_NAME = { __proto__: null, submit: "Submit", reset: "Reset" };
    // Headless UI and MUI open a dialog without <dialog>, and a closed one can stay in the page
    function openModal(doc) {
        var found = doc.querySelectorAll ? [].slice.call(doc.querySelectorAll("[aria-modal=true]")) : [];
        return found.filter(function (e) {
            var r = e.getBoundingClientRect(), s = g.getComputedStyle(e);
            if (doc.elementFromPoint) {
                var mid = function (a, b, max) { return Math.min(Math.max((a + b) / 2, 0), max - 1); };
                return e.contains(doc.elementFromPoint(mid(r.left, r.right, g.innerWidth), mid(r.top, r.bottom, g.innerHeight)));
            }
            return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
        }).pop();
    }
    function probe(options) {
        var o = options || {};
        var doc = g.document;
        var root = (o.root && doc.querySelector(o.root)) || doc.querySelector("dialog[open]") || openModal(doc) || doc.body;
        var min = o.minTarget || 24;
        var words = (o.vocab || []).map(function (w) { return String(w).trim().toLowerCase(); }).filter(Boolean);
        var cs = function (e) { return g.getComputedStyle(e); };
        var box = function (e) { return e.getBoundingClientRect(); };
        // checkVisibility knows about a closed <details>, whose content keeps its box
        var vis = function (e) { var r = box(e), s = cs(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && (!e.checkVisibility || e.checkVisibility()); };
        var all = function (sel) { return [].slice.call(root.querySelectorAll(sel)).filter(vis); };
        var label = function (e) { var c = e.className && typeof e.className === "string" ? e.className.trim() : ""; return e.tagName.toLowerCase() + (c ? "." + c.split(/\s+/)[0] : ""); };
        var hiddenIn = function (n, stop) {
            for (var cur = n; cur && cur !== stop; cur = cur.parentElement) {
                var st = cs(cur);
                if (cur.getAttribute("aria-hidden") === "true" || cur.getAttribute("hidden") !== null || st.display === "none" || (cur === n && st.visibility === "hidden"))
                    return true;
            }
            return false;
        };
        // the text a screen reader gets: an icon font's <span aria-hidden="true">close</span> is not in it
        var said = function (n, skip) {
            if (!n.childNodes) {
                return n.textContent;
            }
            return [].map.call(n.childNodes, function (c) {
                if (c.nodeType === 3) {
                    return c.nodeValue;
                }
                return c.nodeType === 1 && c !== skip && !hiddenIn(c, n) ? said(c, skip) : "";
            }).join("");
        };
        // a drawn switch often has an empty label for its track and another one with the words
        var labelText = function (e, tr) {
            return [].map.call(e.labels || [], function (l) {
                // A hidden native label contributes its whole subtree, unlike a visible label with a hidden icon.
                return tr(l.getAttribute && hiddenIn(l) ? l.textContent : said(l, e));
            }).filter(Boolean).join(" ");
        };
        var name = function (e) {
            var ids = (e.getAttribute("aria-labelledby") || "").match(/\S+/g) || [];
            var referencedName = ids.map(function (id) {
                var target = doc.getElementById(id);
                return target ? (target.textContent || "").trim() : "";
            }).filter(Boolean).join(" ");
            var tag = e.tagName, type = (e.getAttribute("type") || "").toLowerCase();
            // an input's typed value or a select's option text is not its name; only button-like inputs use value, image inputs use alt
            var own = tag === "SELECT" || tag === "TEXTAREA" ? "" : tag === "INPUT" ? (/^(button|submit|reset)$/.test(type) ? e.value : type === "image" ? e.getAttribute("alt") : "") : said(e);
            var tr = function (v) { return (v || "").trim(); };
            var named = tr(e.getAttribute("aria-label")) || referencedName || tr(own) || tr(e.getAttribute("title")) || labelText(e, tr) || "";
            // an option's label is not the name of its select
            if (named || !e.querySelectorAll || tag === "SELECT") {
                return named;
            }
            if (tag === "INPUT" && e.getAttribute("value") === null && DEFAULT_NAME[type]) {
                return DEFAULT_NAME[type];
            }
            return [].slice.call(e.querySelectorAll("img[alt],[aria-label]")).map(function (i) {
                return hiddenIn(i, e) ? "" : tr(i.getAttribute("aria-label")) || tr(i.getAttribute("alt"));
            }).filter(Boolean).join(" ");
        };
        // Radix keeps a native input for forms behind its checkbox and select, and a closed drawer is often inert
        var unheard = function (e) { return !!e.closest && e.getAttribute("tabindex") === "-1" && !!e.closest("[aria-hidden=true]"); };
        var offLimits = function (e) {
            if (!e.closest) {
                return false;
            }
            // a modal dialog still works inside an inert page
            var inert = e.closest("[inert]");
            if (inert && !inert.contains(root)) {
                return true;
            }
            var r = box(e);
            return unheard(e) && (cs(e).pointerEvents === "none" || (r.width <= 1 && r.height <= 1));
        };
        var controls = all(CONTROLS).filter(function (e) { return !offLimits(e); });
        var R = { viewport: [g.innerWidth, g.innerHeight], controls: controls.length };
        R.noName = controls.filter(function (e) { return !unheard(e) && !name(e); }).map(function (e) { return e.outerHTML.slice(0, 100); });
        var inText = function (e) {
            var p = e.parentElement;
            return e.tagName === "A" && !!p && [].some.call(p.childNodes || [], function (c) { return c.nodeType === 3 && c.nodeValue.trim() !== ""; });
        };
        var reach = function (e, r) {
            return ["::before", "::after"].reduce(function (area, side) {
                var s = g.getComputedStyle(e, side), base = e;
                if (s.position !== "absolute" || s.content === "none" || s.display === "none" || s.pointerEvents === "none") {
                    return area;
                }
                while (base.parentElement && cs(base).position === "static") {
                    base = base.parentElement;
                }
                var left = box(base).left + base.clientLeft + parseFloat(s.left);
                var top = box(base).top + base.clientTop + parseFloat(s.top);
                var right = box(base).left + base.clientLeft + base.clientWidth - parseFloat(s.right);
                var bottom = box(base).top + base.clientTop + base.clientHeight - parseFloat(s.bottom);
                var covers = left <= r.left + 1 && top <= r.top + 1 && right >= r.right - 1 && bottom >= r.bottom - 1;
                return covers ? { width: right - left, height: bottom - top } : area;
            }, r);
        };
        // a visually hidden input (sr-only) is not the target, the label drawn for it is
        var aim = function (e) {
            var r = box(e), l = r.width <= 1 && r.height <= 1 && e.labels && e.labels[0];
            return l && l.getBoundingClientRect ? box(l) : reach(e, r);
        };
        R.small = controls.filter(function (e) { var r = aim(e); return (r.width < min || r.height < min) && (r.width > 1 || r.height > 1) && !inText(e); })
            .map(function (e) { var r = aim(e); return name(e).slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height); });
        R.positiveTabindex = all("[tabindex]").filter(function (e) { return parseInt(e.getAttribute("tabindex"), 10) > 0; }).length;
        // a decorative role, aria-hidden (its own or a parent's) or another accessible name is as good as an alt, like the img-no-alt rule
        R.imgNoAlt = all("img").filter(function (e) {
            var role = (e.getAttribute("role") || "").trim().toLowerCase();
            return e.getAttribute("alt") === null && role !== "presentation" && role !== "none" && !hiddenIn(e) && !(e.getAttribute("aria-label") || "").trim() && !(e.getAttribute("aria-labelledby") || "").trim();
        }).length;
        R.h1 = all("h1").length;
        var seen = {};
        controls.forEach(function (e) { if (/^(BUTTON|A)$/.test(e.tagName)) {
            var nm = name(e);
            if (nm) {
                var k = e.tagName + ":" + nm;
                seen[k] = (seen[k] || 0) + 1;
            }
        } });
        R.dupNames = Object.keys(seen).filter(function (k) { return seen[k] > 1; }).map(function (k) { return k + " x" + seen[k]; }).slice(0, 8);
        R.clickableNonControls = all("*").filter(function (e) {
            return !SEMANTIC.test(e.tagName) && !e.getAttribute("role") && cs(e).cursor === "pointer" && !e.closest("button,a,summary,label,[role=button]") &&
                !(e.parentElement && cs(e.parentElement).cursor === "pointer");
        }).map(label).slice(0, 8);
        // content that a scroller or a clipped box cuts off does not widen the page
        var cut = function (e) {
            var pos = cs(e).position;
            for (var p = e.parentElement; p && p !== doc.body && pos !== "fixed"; p = p.parentElement) {
                var st = cs(p);
                // an absolute box is only cut by the ancestors that position it
                if (pos === "absolute" && st.position === "static") {
                    continue;
                }
                if (/^(?:auto|scroll|hidden|clip)$/.test(st.overflowX)) {
                    return /^(?:auto|scroll)$/.test(st.overflowX) ? 2 : 1;
                }
                pos = st.position;
            }
            return 0;
        };
        R.clipped = all("*").filter(function (e) {
            return !e.children.length && e.textContent.trim() && cs(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && !e.getAttribute("title");
        }).map(function (e) { return e.textContent.trim().slice(0, 40); }).slice(0, 8);
        // overflow: what pushes the page wider than the window
        // innerWidth counts the scrollbar, and a phone browser grows it to fit content that is too wide
        var page = doc.scrollingElement || doc.documentElement;
        var W = (page && page.clientWidth) || g.innerWidth;
        R.pageOverflow = page ? page.scrollWidth - W : 0;
        var overflowRoot = doc.body || root;
        R.overflowOffenders = overflowRoot ? [].slice.call(overflowRoot.querySelectorAll("*")).filter(function (e) { var r = box(e); return r.width > 0 && r.right > W + 0.5; })
            .map(function (e) { return { e: e, cut: cut(e) }; }).filter(function (x) { return x.cut < 2; }).sort(function (a, b) { return a.cut - b.cut; })
            .slice(0, 8).map(function (x) { return label(x.e) + " right=" + Math.round(box(x.e).right) + " " + cs(x.e).position + (x.cut ? " cut off" : ""); }) : [];
        // meaning by color alone: aria-hidden groups of empty, equal boxes with different fills
        R.meaningAlone = all("[aria-hidden=true]").filter(function (e) {
            var k = [].slice.call(e.children);
            if (k.length < 3 || e.textContent.trim())
                return false;
            var fills = {};
            k.forEach(function (c) { fills[cs(c).backgroundColor] = 1; });
            return Object.keys(fills).length > 1;
        }).map(label).slice(0, 5);
        var tips = all("[data-tip],[data-tooltip]");
        R.tooltips = {
            total: tips.length,
            onControl: tips.filter(function (e) { return e.matches(CONTROLS); }).length,
            insideControl: tips.filter(function (e) { return !e.matches(CONTROLS) && e.closest(CONTROLS); }).length
        };
        // text: sizes, contrast, project words, questions in the copy
        var P = function (s) {
            var pct = function (v, scale) { v = v || ""; return v.slice(-1) === "%" ? parseFloat(v) * scale / 100 : parseFloat(v); };
            var m = s.match(/rgba?\(([^)]+)\)/), a;
            if (m) {
                a = m[1].split(/[ ,/]+/).filter(Boolean);
                return [pct(a[0], 255), pct(a[1], 255), pct(a[2], 255), a.length > 3 ? pct(a[3], 1) : 1];
            }
            m = s.match(/color\(srgb ([^)]+)\)/);
            if (m) {
                a = m[1].split(/[ /]+/).filter(Boolean);
                return [pct(a[0], 1) * 255, pct(a[1], 1) * 255, pct(a[2], 1) * 255, a.length > 3 ? pct(a[3], 1) : 1];
            }
            // color-mix(in oklab, ...) computes to oklab(), as every bg-black/80 in Tailwind v4 does
            m = s.match(/okl(?:ch|ab)\(([^)]+)\)/i);
            if (m) {
                var tok = m[1].trim().split(/[ /]+/).filter(Boolean);
                if (tok.length < 3)
                    return null;
                var num = function (v, pct) { return /^none$/i.test(v) ? 0 : (v.slice(-1) === "%" ? parseFloat(v) * pct / 100 : parseFloat(v)); };
                var ang = function (v) {
                    if (/^none$/i.test(v))
                        return 0;
                    var n = parseFloat(v);
                    if (/grad$/i.test(v))
                        return n * Math.PI / 200;
                    if (/rad$/i.test(v))
                        return n;
                    if (/turn$/i.test(v))
                        return n * 2 * Math.PI;
                    return n * Math.PI / 180;
                };
                var polar = /oklch/i.test(m[0]);
                var L = num(tok[0], 1), C = num(tok[1], 0.4), H = polar ? ang(tok[2]) : 0, al = tok.length > 3 ? num(tok[3], 1) : 1;
                var ca = C * Math.cos(H), cb = polar ? C * Math.sin(H) : num(tok[2], 0.4);
                if (isNaN(L) || isNaN(ca) || isNaN(cb) || isNaN(al)) {
                    return null;
                }
                var l_ = L + 0.3963377774 * ca + 0.2158037573 * cb;
                var m_ = L - 0.1055613458 * ca - 0.0638541728 * cb;
                var s_ = L - 0.0894841775 * ca - 1.2914855480 * cb;
                var l = l_ * l_ * l_, mm = m_ * m_ * m_, ss = s_ * s_ * s_;
                var enc = function (v) { v = Math.min(1, Math.max(0, v)); return (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255; };
                return [
                    enc(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * ss),
                    enc(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * ss),
                    enc(-0.0041960863 * l - 0.7034186147 * mm + 1.7076147010 * ss),
                    Math.min(1, Math.max(0, al))
                ];
            }
            return null;
        };
        var over = function (f, b) { var a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
        var edges = function (e) { var r = box(e); return { el: e, left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
        var pictures = all("img,video,canvas").map(edges);
        // text over a hero image: the picture covers it and lies on the background that would be measured
        var onPicture = function (e, base) {
            var t = edges(e);
            return pictures.some(function (r) {
                return r.left <= t.left + 1 && r.top <= t.top + 1 && r.right >= t.right - 1 && r.bottom >= t.bottom - 1 &&
                    !e.contains(r.el) && (!base || base.contains(r.el)) && opacity(r.el) > 0;
            });
        };
        var bgOf = function (e) {
            var L = [], n, s, c, b = [255, 255, 255, 1], i;
            for (n = e; n; n = n.parentElement) {
                s = cs(n);
                if (s.backgroundImage && s.backgroundImage !== "none")
                    return null;
                c = P(s.backgroundColor);
                // lab() or display-p3: skipping it would measure the color behind it
                if (!c && !/\/ 0\)$/.test(s.backgroundColor)) {
                    return null;
                }
                if (c && c[3] > 0) {
                    L.push(c);
                    if (c[3] >= 0.99)
                        break;
                }
            }
            if (onPicture(e, n)) {
                return null;
            }
            for (i = L.length - 1; i >= 0; i--)
                b = over(L[i], b);
            return b;
        };
        var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
        var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        var opacity = function (e) { var v = 1; for (; e; e = e.parentElement) {
            var op = parseFloat(cs(e).opacity);
            if (!isNaN(op))
                v *= op;
        } return v; };
        var fails = {}, sizes = {}, copy = [], questions = [], unchecked = 0, smallText = 0;
        var walker = doc.createTreeWalker(root, 4);
        for (var n; (n = walker.nextNode());) {
            var t = n.nodeValue.trim(), e = n.parentElement;
            if (!t || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vis(e) || e.closest("[disabled],[aria-disabled=true]"))
                continue;
            var s = cs(e), fs = parseFloat(s.fontSize);
            sizes[fs] = (sizes[fs] || 0) + 1;
            if (fs < 12)
                smallText++;
            // SVG text is painted with fill, over shapes that bgOf cannot see
            var fg = e.ownerSVGElement ? null : P(s.color), bg = fg && bgOf(e);
            if (!fg || !bg) {
                unchecked++;
            }
            else {
                fg[3] *= opacity(e);
                // a shadow or a stroke can still paint text whose color is clear
                if (fg[3] === 0) {
                    unchecked++;
                }
                var rt = ratio(over(fg, bg), bg), big = fs >= 24 || (fs >= 18.66 && (parseInt(s.fontWeight, 10) >= 700 || /^bold$/i.test(s.fontWeight || "")));
                // text nobody can see yet, such as a tooltip at opacity 0, has no contrast to fail
                if (fg[3] > 0 && rt < (big ? 3 : 4.5)) {
                    var key = s.color + "|" + bg.map(Math.round).join(",") + "|" + fs;
                    (fails[key] = fails[key] || { n: 0, ratio: +rt.toFixed(2), size: fs, color: s.color, bg: bg.map(Math.round).join(","), sample: t.slice(0, 34) }).n++;
                }
            }
            var low = t.toLowerCase();
            if (VOCAB.test(t) || NOTE.test(t) || words.some(function (w) { return low.indexOf(w) >= 0; })) {
                copy.push(t.slice(0, 80));
            }
            if (/\?$/.test(t) && t.length <= 120 && !e.closest("h1,h2,h3,h4,h5,h6,button,a,summary,label,legend"))
                questions.push(t.slice(0, 80));
        }
        R.sizes = sizes;
        R.smallText = smallText;
        R.contrastFailTotal = Object.keys(fails).reduce(function (a, k) { return a + fails[k].n; }, 0);
        R.contrastFails = Object.keys(fails).map(function (k) { return fails[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
        R.contrastUnchecked = unchecked;
        R.copy = copy.slice(0, 12);
        R.questionsInCopy = questions.slice(0, 10);
        return R;
    }
    if (typeof module !== "undefined" && module.exports)
        module.exports = probe;
    else
        g.unslopProbe = probe;
})(typeof window !== "undefined" ? window : globalThis);

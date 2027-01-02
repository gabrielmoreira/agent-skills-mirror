#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");
const detector = require("./detect.js");
const { walk, loadConfig, ignoredPath, stackForFile, blankComments, blankTemplateComments, commentStack, stringLiterals, dartRawQuote, jsxCanStart, regexInExpression, skipRegex } = detector;
const BRACE_LIMIT = 4000;
const KINDS = [
    ["link", "links"],
    ["field", "fields"],
    ["handler", "handlers"],
    ["testid", "test ids"],
    ["id", "ids"],
    ["route", "routes"],
    ["file", "files"],
];
const usage = `Usage:
  node record.js [paths...]           record the wiring before a treatment
  node record.js --check [paths...]   check that nothing recorded went missing
Options:
  --file <path>   where the record lives (default .unslop-anything/wiring.json)
  --json          print the result as JSON`;
// index just past the ")" matching the "(" at `at`, or -1; bounded so hostile input cannot stall record
function closeParen(text, at) {
    let depth = 0;
    let quote = "";
    for (let i = at; i < text.length && i < at + 4000; i++) {
        const ch = text[i];
        if (quote) {
            if (ch === "\\")
                i++;
            else if (ch === quote)
                quote = "";
        }
        else if (ch === '"' || ch === "'" || ch === "`") {
            quote = ch;
        }
        else if (ch === "(") {
            depth++;
        }
        else if (ch === ")" && --depth === 0) {
            return i + 1;
        }
    }
    return -1;
}
// () => (save()) names save; parens around only a part of the body, as in (async () => {})(),
// or around an object literal or another arrow stay
function withoutParens(body) {
    let inner = body;
    while (/^\((?!\s*(?:\{|(?:async\s+)?function(?![\w$])|(?:async\s*)?(?:[A-Za-z_$][\w$]*|\([^()]*\))\s*=>))/.test(inner)) {
        const end = closeParen(inner, 0);
        if (end === -1 || !/^[\s;}]*$/.test(inner.slice(end))) {
            break;
        }
        inner = inner.slice(1, end - 1).trim();
    }
    return inner;
}
// the conditions before the last && of a handler, canEdit && save(); a condition stays on one line
const GUARD = /^(?:(?:"[^"\n]*"|'[^'\n]*'|[^\n;{}?,()[\]=!<>&|"'`]|\([^()\n]*\)|\[[^[\]\n]*\]|\?\.|[=!<>]=+(?!=)|[!<>](?!=))+?(?:\n\s*)?&&\s*(?!\s))+(?=[A-Za-z_$(])/;
// setTimeout(() => save(), 100) and startTransition(async () => { await save() }) only say when it runs
function deferredWork(body) {
    const lead = /^(?:(?:React|ReactDOM|window)\s*\.\s*)?(?:startTransition|flushSync|setTimeout|requestAnimationFrame|queueMicrotask)\s*(\(\s*(?:async\s*)?(?:\(\s*(?:[A-Za-z_$][\w$]*\s*)?\)|[A-Za-z_$][\w$]*)\s*=>\s*\{?\s*)(?=[A-Za-z_$])/.exec(body);
    if (!lead) {
        return body;
    }
    const end = closeParen(body, lead[0].length - lead[1].length);
    if (end === -1) {
        return body.slice(lead[0].length);
    }
    // without the closing parenthesis and the delay before it
    const work = body.slice(lead[0].length, end - 1);
    if (lead[1].includes("{")) {
        return work.slice(0, work.lastIndexOf("}"));
    }
    return work.replace(/,\s*[\w$.]+(?:\([^()]*\))?$/, "");
}
function callee(expression) {
    let body = expression
        .trim()
        // ref.current!.focus() and (ref.current as HTMLInputElement).focus() both call ref.current.focus()
        .replace(/([\w$\])])!(?=\.)/g, "$1")
        .replace(/(?<![\w$)\]]|[^=]>)\(\s*([\w$.?]+)(?:\s+as\s+[\w$.]+(?:<[^<>()]*>|\[\])?)+\s*\)(?=\s*\??\.)/g, "$1")
        .replace(/^async\s+/, "")
        // a typed arrow, (): void => goBack(), is read past its return type
        .replace(/^(?:\([^()]*\)(?:\s*:[^=(){}]+(?==>))?|[A-Za-z_$][\w$]*)\s*=>\s*\{?\s*/, "")
        .replace(/^function\s*\w*\s*\([^()]*\)\s*\{\s*/, "")
        .replace(/^\{\s*/, "");
    // #1626: a leading e.preventDefault(); or event.stopPropagation(); on the handler's own
    // parameter is not the work the handler does, so name the call after it. Alone, it is still named.
    const param = /^(?:async\s+)?(?:function\s*\w*\s*)?\(\s*([A-Za-z_$][\w$]*)|^(?:async\s+)?([A-Za-z_$][\w$]*)\s*=>/.exec(expression.trim());
    // an inline handler declares no parameter: it has event in HTML, $event in Vue and Angular
    const event = param ? param[1] || param[2] : /^(?:\$event|event)\b|$/.exec(body)[0];
    if (event && event !== "function") {
        const cancel = new RegExp(`^${event.replace(/\$/g, "\\$")}\\??\\.(?:preventDefault|stopPropagation)(?:\\?\\.)?\\s*\\(\\s*\\)(?:\\s*;[\\s;]*|[^\\S\\n]*\\n\\s*)(?=[^\\s};/])`);
        for (let lead; (lead = cancel.exec(body));) {
            body = body.slice(lead[0].length);
        }
    }
    body = pastCondition(withoutParens(body));
    // #1556: a Swift handler wraps its call in try/await and often a Task,
    // so strip those prefixes to reach the call itself
    for (let prev = ""; prev !== body;) {
        prev = body;
        body = afterDeclaration(body);
        body = body
            // a try block, or Swift's do block, names the call inside it
            .replace(/^(?:try|do)\s*\{\s*/, "")
            .replace(/^(?:(?:await|return|void|try)\s+|try[?!]\s*|_\s*=(?!=)\s*)+/, "")
            .replace(/^Task(?:\.detached)?\s*(?:\([^()]*\))?\s*\{\s*/, "")
            // [weak self] in and @MainActor in open the closure
            .replace(/^(?:@[A-Z]\w*\s+|\[[\w\s,=.]*\]\s*)+(?:\(\s*\)\s*)?in\s+/, "");
        body = pastSwiftCondition(body);
        body = deferredWork(body);
    }
    const branch = firstBranch(body);
    if (branch !== body) {
        return callee(branch);
    }
    // switch (e.key) { case "Enter": save(); } is named by the work of its first case
    const inCase = body.replace(/^switch\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\{\s*(?:(?:case(?![\w$])(?:[^:;{}"'\n]|"[^"\n]*"|'[^'\n]*')*|default\s*):\s*)+(?:\{\s*)?(?=[A-Za-z_$])/, "");
    if (inCase !== body) {
        body = afterDeclaration(inCase).replace(/^(?:await|return|void)\s+/, "");
    }
    // #1555: a conditional body names the call inside it, not the if: { if (enabled) { vm.open() } }
    // so does a loop: for (const id of ids) { remove(id) }, but not while (queue.pop()) {}
    while (/^(?:if|(?:while|for(?:\s+await)?)(?!\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*(?:;|\{\s*\})))\s*\(/.test(body)) {
        const end = closeParen(body, body.indexOf("("));
        if (end === -1)
            break;
        body = body.slice(end).replace(/^\s*(?:\{\s*){0,2}/, "")
            // if (busy) { return; } save(); goes on after the block, or in its else
            .replace(/^(?:continue|return(?:@[A-Za-z_$][\w$]*)?(?:\s+(?:null|undefined|true|false))?)[ \t]*(?:;|\r?\n|(?=\}))\s*(?:\}\s*)?(?:else\b\s*\{?\s*)?(?=[!A-Za-z_$(])/, "")
            // nothing follows the early return
            .replace(/^return\s*;[\s;}]*$/, "");
        body = afterThrow(body);
        for (let prev = ""; prev !== body;) {
            prev = body;
            body = afterDeclaration(body.replace(/^(?:try\s*\{\s*)?(?:(?:await|return|void)\s+)?/, ""));
        }
    }
    // Flutter: setState(() { _open = true; }) and unawaited(save()) only say how the work runs
    body = body.replace(/^(?:unawaited\s*\([\s(]*|setState\s*\(\s*\(\s*\)\s*(?:\{|=>)\s*(?=(?!if\b)[\w$.]+\s*(?:=(?!=)|\(|\+\+|--)))+/, "");
    // canEdit && save() names save, as the body of an if does
    const guard = GUARD.exec(body.slice(0, 500))?.[0] ?? "";
    const guarded = withoutParens(body.slice(guard.length)).replace(/^(?:(?:await|return|void)\s+)+/, "");
    const arrow = guard && /^\(\s*(?=(?:async\s+)?(?:\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>)/.exec(guarded);
    if (arrow) {
        return callee(guarded.slice(arrow[0].length));
    }
    // save() && ready does its work first
    if (!guard.includes("(") || /^[\w$.?]+\s*\(/.test(guarded)) {
        body = guarded;
    }
    // Navigator.of(context).pop() and ref.read(cart.notifier).clear() end in the method that does the work
    const lookup = /^((?:[A-Za-z_$][\w$]*\s*\.\s*)+(?:of|read))\s*(?:<[^<>()]*>\s*)?\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*[?!]?\.\s*([A-Za-z_$][\w$]*)/.exec(body.slice(0, 500));
    if (lookup) {
        return `${lookup[1].replace(/\s+/g, "")}.${lookup[2]}`;
    }
    // #1412: a Kotlin method reference keeps its method, vm::save and ::logOut
    const ref = /^((?:[A-Za-z_$][\w$.]*)?::[A-Za-z_$][\w$]*)/.exec(body);
    if (ref) {
        return ref[1];
    }
    // a formatter moves a long chain to new lines, api\n  .orders\n  .save(), which changes nothing
    const m = /^[!]?\s*([A-Za-z_$][\w$]*(?:(?:[ \t\r]*\n\s*)?\??\.(?:[ \t\r]*\n\s*)?#?[A-Za-z_$][\w$]*)*)/.exec(body) ??
        /(?<![\w$.])((?:(?:React|ReactDOM|window)\.)?(?:for|while|switch|startTransition|flushSync|setTimeout|requestAnimationFrame|queueMicrotask|withAnimation|DispatchQueue\.main\.async|unawaited))\s*[({]/.exec(expression);
    return m ? m[1].replace(/\s+/g, "").replace(/\?\./g, ".") : null;
}
const SUBJECT = String.raw `\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*`;
const BRANCHES = new RegExp(String.raw `^(?:when\s*(?:${SUBJECT})?\{|switch\s*${SUBJECT}\{(?!\s*(?:case|default)\b)|switch\s(?!\s*\()[^{}\n]+\{)\s*`);
const BRANCH = String.raw `^(?:(?:@unknown\s+)?(?:case(?![\w$])(?:[^:;{}"\n]|,\s*\n|"[^"\n]*")*|default\s*):|(?:(?![=-]>)[^:;{}"\n]|::|"[^"\n]*")*[=-]>)\s*`;
const IDLE_BRANCH = new RegExp(String.raw `${BRANCH}(?:\{\s*\}|(?:break|fallthrough|null|true|false|Unit|return(?:@\w+)?(?:[ \t]+(?:true|false))?)(?=\s*[;,\n}]))[\s;,]*`);
const BRANCH_LABEL = new RegExp(String.raw `${BRANCH}(?=[A-Za-z_:{])`);
function firstBranch(body) {
    const head = BRANCHES.exec(body);
    if (!head) {
        return body;
    }
    let rest = body.slice(head[0].length, head[0].length + BRACE_LIMIT);
    for (let idle; (idle = IDLE_BRANCH.exec(rest));) {
        rest = rest.slice(idle[0].length);
    }
    const label = BRANCH_LABEL.exec(rest);
    return label ? rest.slice(label[0].length) : body;
}
// Swift writes conditions without parentheses: if editing { save() } and guard ok else { return }.
// A guard, or an if that only returns, is read past; any other if is read into.
const SWIFT_TEST = String.raw `(?:[^(){}\n;\`]|,[ \t]*\n|\((?:[^(){}]|\([^(){}]*\))*\))+`;
const SWIFT_EXIT = new RegExp(String.raw `^(?:guard\s${SWIFT_TEST}(?:\n\s*)?\belse\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}|if\s(?!\s*\()${SWIFT_TEST}\{\s*return\s*\}(?:\s*else\b\s*\{?)?)[\s;]*(?=[A-Za-z_#])`);
// the body of a Swift if; its conditions can span lines and hold closures in parentheses
function insideSwiftIf(body) {
    if (!/^if\s(?!\s*\()/.test(body)) {
        return body;
    }
    let depth = 0;
    for (const m of body.slice(0, BRACE_LIMIT).matchAll(/"(?:[^"\\\n]|\\.)*"|[()[\]{};]/g)) {
        if (m[0] === ";") {
            break;
        }
        if (m[0] === "{" && depth === 0) {
            const inner = body.slice(m.index + 1).trimStart().replace(/^return\s*\}(?:\s*else\b\s*\{?)?[\s;]*(?=[A-Za-z_#])/, "");
            return /^[A-Za-z_#]/.test(inner) ? inner : body;
        }
        depth += "([{".includes(m[0]) ? 1 : 0;
        depth -= ")]}".includes(m[0]) ? 1 : 0;
    }
    return body;
}
function pastSwiftCondition(body) {
    for (let prev = ""; prev !== body;) {
        prev = body;
        // withAnimation { open = true } and DispatchQueue.main.async { ... } only say how the work runs
        body = body.replace(/^(?:withAnimation|DispatchQueue\.main\.async)\s*(?:\((?:[^()]|\([^()]*\))*\)\s*)?\{\s*(?=[A-Za-z_])/, "");
        // a #if for one platform sits on a line of its own
        body = body.replace(/^#(?:if|elseif|else)\b[^\n]*\n\s*/, "").replace(SWIFT_EXIT, "");
    }
    return insideSwiftIf(body);
}
// index just past the statement at the start of `body`: a `;`, or a line end that does not
// continue the expression, outside any bracket, string or regex; -1 when it runs past the limit
function statementEnd(body, separator = ";") {
    const token = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|(?<=[=(,:?&|!] ?)\/(?![*/])(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/|\s+|\S/g;
    const joins = /[=,.?:&|+*/<>-]$/;
    const continues = /^(?!\+\+|--)[=,.?:&|+*/-]/;
    const text = body.slice(0, BRACE_LIMIT);
    let depth = 0;
    let last = "";
    for (const m of text.matchAll(token)) {
        const part = m[0];
        const next = text.slice(m.index + part.length, m.index + part.length + 2);
        if (depth === 0 && (part === separator || (part.includes("\n") && /^\s/.test(part) && !joins.test(last) && !continues.test(next)))) {
            return m.index + part.length;
        }
        if ("([{".includes(part)) {
            depth++;
        }
        if (")]}".includes(part) && --depth < 0) {
            return m.index;
        }
        last = part.trim() || last;
    }
    return text.length < body.length ? -1 : body.length;
}
// { const next = !open; setOpen(next); } does its work after the declaration. A body that
// holds nothing else is named by the declared value.
function afterDeclaration(body) {
    // the = of a default in { id = 1 } or of an arrow type is not the assignment
    const head = /^(?:const|let|var|final|val)\s(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}|\[[^[\]]*\]|=>|[^=;{[])*=\s*/.exec(body.slice(0, BRACE_LIMIT));
    if (!head) {
        // let status: Status is filled in by the work that follows
        return body.replace(/^(?:let|var)\s+[A-Za-z_$][\w$]*[ \t]*(?::(?:[^=;\n{}]|\{[^{}]*\})+)?(?:;|\r?\n)\s*/, "");
    }
    const end = statementEnd(body);
    if (end === -1) {
        return "";
    }
    const rest = body.slice(end).trimStart();
    return /^[\s;]*(?:[})]|$)/.test(rest) ? body.slice(head[0].length, end) : rest;
}
// if (!user) { throw new Error("...") } only stops the handler, so the work comes after it
function afterThrow(body) {
    const end = /^throw(?![\w$])/.test(body) ? statementEnd(body) : -1;
    if (end === -1) {
        return body;
    }
    const rest = body.slice(end).replace(/^[\s;]*(?:\}[\s;]*)?(?:else(?![\w$])\s*(?:\{\s*\}|\{)?\s*)?/, "");
    return /^[!A-Za-z_$(]/.test(rest) ? rest : body;
}
function valueAfter(code, at) {
    const rest = code.slice(at);
    const quoted = /^\s*(["'`])([\s\S]*?)\1/.exec(rest);
    if (quoted)
        return quoted[2];
    if (/^\s*\{/.test(rest)) {
        const open = at + rest.indexOf("{");
        let depth = 0;
        for (let i = open; i < code.length && i < open + BRACE_LIMIT; i++) {
            if (code[i] === "{")
                depth++;
            else if (code[i] === "}" && --depth === 0)
                return code.slice(open + 1, i);
        }
        return null;
    }
    const bare = /^\s*((?:[A-Za-z_$][\w$.]*)?::[A-Za-z_$][\w$]*|[A-Za-z_$][\w$.]*)/.exec(rest);
    return bare ? bare[1] : null;
}
// where each call of a chain like $("#save").addClass("on").on("click", save) starts
function chainedCalls(code, from) {
    const starts = [];
    const call = /\s*\.\s*\w+\s*(?=\()/y;
    for (let at = from; at !== -1 && starts.length < 20; at = closeParen(code, call.lastIndex)) {
        call.lastIndex = at;
        if (!call.test(code)) {
            break;
        }
        starts.push(at);
    }
    return starts;
}
// const onSubmit = async (values) => { ... } and useCallback((id) => { ... }, []) are named by their body
function declaredBody(code, at) {
    const open = /^\s*(?:(?:React\s*\.\s*)?use(?:NonReactive)?Callback\s*(?:<(?:[^<>()]|=>|\([^()]*\)|<[^<>()]*>){0,200}>\s*)?\(\s*(?:async\b\s*)?|\$\(\s*(?:async\b\s*)?|async\b\s*)?(?:function\b\s*[\w$]*\s*)?(?=\(|[A-Za-z_$][\w$]*\s*=>)/.exec(code.slice(at, at + 400));
    if (!open) {
        return null;
    }
    const from = at + open[0].length;
    const end = code[from] === "(" ? closeParen(code, from) : from + /^[\w$]+/.exec(code.slice(from, from + 200))[0].length;
    const head = end === -1 ? null : /^\s*(?:(?=\{)|(?::(?:[^=;{}]|\{[^{}]*\}(?=\s*[>|&,\]=]))*?)?(?:=>\s*|(?=\{(?![^{}]*\}\s*[>|&,\]=]))))/.exec(code.slice(end, end + 300));
    if (!head) {
        return null;
    }
    const start = end + head[0].length;
    // callee reads past an e.preventDefault() of the handler's own parameter
    const param = /^\(?\s*([A-Za-z_$][\w$]*)/.exec(code.slice(from, from + 200));
    const arrow = param ? `(${param[1]}) => ` : "";
    if (code[start] !== "{") {
        const group = code[start] === "(" ? closeParen(code, start) : -1;
        const isWhole = group !== -1 && /^\s*(?:[,);}]|$)/.test(code.slice(group, group + 200));
        return arrow + code.slice(start, isWhole ? group : start + 200);
    }
    const body = valueAfter(code, start) ?? code.slice(start + 1, start + BRACE_LIMIT);
    // 'worklet' and "use server" only say where it runs
    return arrow + body.replace(/^\s*(["'])(?:worklet|use \w+)\1[\s;]*/, "");
}
function unclosedParens(code) {
    let until = 0;
    return (at) => {
        if (code[at] === "(" && at >= until && closeParen(code, at) === -1) {
            until = at + 4000;
        }
        return at < until;
    };
}
const STATE = /^(?:React\s*\.\s*)?(?:shallowRef|ref|use(?:Ref|State|Memo)|computed|(?:linkedS|createS|s)ignal|createMemo|derived|\$derived|\$state|atom)(?![\w$])/;
function assignedHandler(code, at, separator) {
    const body = declaredBody(code, at);
    if (body !== null) {
        return body;
    }
    const text = code.slice(at, at + 400);
    const end = statementEnd(text, separator);
    const value = code.slice(at, at + (end < 400 ? end : BRACE_LIMIT)).replace(/[\s;,]+$/, "");
    if (/^[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*$/.test(value)) {
        return /^(?:true|false)$/.test(value) ? null : value;
    }
    const called = /^(?:await\s+)?([A-Za-z_$][\w$.?]*)\s*(?:<[^()]{0,200}>\s*)?\(/.exec(value)?.[1] ?? "";
    if (!/^(?!(?:async|function|new)\b)[A-Za-z_$(!]/.test(value) || STATE.test(value) || /\.(?:every|filter|find\w*|includes|map|reduce|some)$/.test(called)) {
        return null;
    }
    return /=>|(?<![\w$])(?:function(?![\w$])|on[A-Z])/.test(value) || /\.bind$|callback|debounce|event|handle|listener|submit|throttle/i.test(called) ? value : null;
}
// Lit binds an event to a template expression, @click=${this.save} or @click="${this.save}"
function pastTemplateSign(code, at) {
    const sign = /^["']?\$(?=\{)/.exec(code.slice(at, at + 3));
    return sign ? at + sign[0].length : at;
}
// comments stay inside a template, and nothing is how Lit leaves an attribute out
function litValue(code, at) {
    return valueAfter(code, at)
        ?.replace(/^(?:\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/))+/, "")
        .replace(/(?<![\w$.])nothing(?![\w$.(])/g, "undefined");
}
// #1560: Pair braces once so unclosed Button actions do not rescan each other.
function braceEnds(code) {
    const ends = new Map();
    const opens = [];
    for (let i = 0; i < code.length; i++) {
        if (code[i] === "{")
            opens.push(i);
        else if (code[i] === "}" && opens.length) {
            const open = opens.pop();
            if (i - open < BRACE_LIMIT)
                ends.set(open, i);
        }
    }
    return ends;
}
// #1622: braceEnds for template expressions: a quote inside braces opens a JS string, so the
// `}` in onclick={() => alert("}")} does not end the expression. Text outside braces is prose,
// where quotes mean nothing. One pass; a quote with no closer is read as a plain character.
function expressionBraceEnds(code) {
    const ends = new Map();
    const opens = [];
    const unclosed = {};
    for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        if (ch === "{")
            opens.push(i);
        else if (ch === "}" && opens.length) {
            const open = opens.pop();
            if (i - open < BRACE_LIMIT)
                ends.set(open, i);
        }
        else if (opens.length && ch === "/" && regexInExpression(code, i)) {
            i = skipRegex(code, i) - 1;
        }
        else if (opens.length && (ch === '"' || ch === "'" || ch === "`") && !(i >= (unclosed[ch] ?? Infinity))) {
            let j = i + 1;
            while (j < code.length && code[j] !== ch)
                j += code[j] === "\\" ? 2 : 1;
            if (j >= code.length)
                unclosed[ch] = i;
            else
                i = j;
        }
    }
    return ends;
}
function jsQuoteEnd(code, from) {
    const quote = code[from];
    for (let i = from + 1; i < code.length; i++) {
        if (code[i] === "\\")
            i++;
        else if (code[i] === quote)
            return i + 1;
        else if (code[i] === "\n" || code[i] === "\r")
            return i;
    }
    return code.length;
}
const MARKUP_TEMPLATE = /(?:(?<![\w$.])(?:html|svg)(?:<[\w$.,|[\] ]*>)?|\/\*\s*(?:html|HTML)\s*\*\/|(?<![\w$])template\s*:|\.\s*(?:inner|outer)HTML\s*\+?=|\.\s*(?:append|html|prepend|insertAdjacentHTML)\s*\((?:\s*["'][A-Za-z]+["']\s*,)?)\s*$/;
// #1774: index real JSX opening tags and expression braces in one pass. JSX
// prose is not JavaScript; quoted props are opaque, but every braced prop and
// child can re-enter JS and contain another JSX element. No recursive rescans.
function jsMarkup(code, allowJsx) {
    const tags = new Set();
    const ends = new Map();
    const opaque = [];
    const templates = [];
    const comments = new Map();
    const frames = [{ kind: "code", braces: [] }];
    const tag = /<(\/?)([A-Za-z_$][\w$:.-]*)(?=[\s/>])|<(\/?)>/y;
    const textEnd = /[<{]/g;
    const expression = (at) => {
        const parent = frames.at(-1);
        const isMarkup = parent && "isMarkup" in parent ? parent.isMarkup : undefined;
        frames.push({ kind: "code", braces: [at], expression: true, isMarkup });
    };
    const beforeComments = (at, space) => {
        let before = at;
        for (let i = at; i > 0;) {
            if (comments.has(i))
                before = i = comments.get(i);
            else if (space.test(code[i - 1]))
                i--;
            else
                break;
        }
        return before;
    };
    for (let i = 0; i < code.length;) {
        const frame = frames[frames.length - 1];
        const ch = code[i];
        if (frame.kind === "template") {
            // Only raw template text is opaque. Enter JavaScript at each unescaped ${.
            const start = frame.start;
            while (i < code.length && code[i] !== "`" && !code.startsWith("${", i)) {
                i += code[i] === "\\" ? 2 : 1;
            }
            if (frame.isMarkup) {
                templates.push([start, i]);
            }
            if (code.startsWith("${", i)) {
                opaque.push([start, i + 1]);
                expression(i + 1);
                i += 2;
            }
            else {
                i = Math.min(i + 1, code.length);
                opaque.push([start, i]);
                frames.pop();
            }
            continue;
        }
        if (frame.kind === "tag") {
            if (ch === '"' || ch === "'") {
                const close = code.indexOf(ch, i + 1);
                const stop = close === -1 ? code.length : close + 1;
                opaque.push([i, stop]);
                i = stop;
                continue;
            }
            if (ch === "{")
                expression(i);
            else if (ch === ">") {
                frames.pop();
                if (frame.closing) {
                    const parent = frames.at(-1);
                    if (parent && "name" in parent && parent.name === frame.name)
                        frames.pop();
                }
                else {
                    if (frame.name)
                        tags.add(frame.start);
                    if (code[i - 1] !== "/")
                        frames.push({ kind: "text", name: frame.name });
                }
            }
            else if (ch === "<") {
                // An unmatched tag is not allowed to swallow the next candidate.
                frames.pop();
                continue;
            }
        }
        else {
            if (allowJsx && ch === "<") {
                tag.lastIndex = i;
                const m = tag.exec(code);
                const before = comments.size ? beforeComments(i, /\s/) : i;
                const tail = code.slice(Math.max(0, before - 64), before);
                const canStart = frame.kind === "text" || jsxCanStart(code, before, comments) ||
                    /(?:[;\n]\s*|\bexport\s+default\s*)$/.test(tail) ||
                    (before !== i && code.slice(before, i).includes("\n"));
                if (m && canStart && !(frame.kind === "code" && (m[1] || m[3] ||
                    /^\s+extends\b/.test(code.slice(tag.lastIndex, tag.lastIndex + 32))))) {
                    frames.push({ kind: "tag", start: i, name: m[2] ?? "", closing: Boolean(m[1] || m[3]) });
                    i = m[2] ? tag.lastIndex : tag.lastIndex - 1; // fragments include their closing angle
                    continue;
                }
            }
            if (frame.kind === "text") {
                if (ch === "{")
                    expression(i);
                else {
                    textEnd.lastIndex = i + 1;
                    const stop = textEnd.exec(code)?.index ?? code.length;
                    opaque.push([i, stop]);
                    i = stop;
                    continue;
                }
            }
            else if (ch === "`") {
                const isMarkup = frame.isMarkup || MARKUP_TEMPLATE.test(code.slice(Math.max(0, i - 80), i));
                frames.push({ kind: "template", start: i++, isMarkup });
                continue;
            }
            else if (ch === "/" && (code[i + 1] === "/" || code[i + 1] === "*")) {
                // Mask only actual JavaScript comments, not comment-like template text.
                const line = code[i + 1] === "/";
                const end = code.indexOf(line ? "\n" : "*/", i + 2);
                const stop = end === -1 ? code.length : end + (line ? 0 : 2);
                comments.set(stop, i);
                opaque.push([i, stop]);
                i = stop;
                continue;
            }
            else if (ch === '"' || ch === "'" ||
                (ch === "/" && regexInExpression(code, comments.size ? beforeComments(i, /[ \t]/) : i))) {
                const stop = ch === "/" ? skipRegex(code, i) : jsQuoteEnd(code, i);
                opaque.push([i, stop]);
                i = stop;
                continue;
            }
            else if (ch === "{")
                frame.braces.push(i);
            else if (ch === "}" && frame.braces.length) {
                const open = frame.braces.pop();
                if (i - open < BRACE_LIMIT)
                    ends.set(open, i);
                if (frame.expression && frame.braces.length === 0) {
                    frames.pop();
                    const parent = frames[frames.length - 1];
                    if (parent.kind === "template")
                        parent.start = i + 1;
                }
            }
        }
        i++;
    }
    // Leave the text intact for indices and attributes, except for JS comments.
    const parts = [];
    let start = 0;
    for (const [to, from] of comments) {
        parts.push(code.slice(start, from), code.slice(from, to).replace(/[^\r\n]/g, " "));
        start = to;
    }
    parts.push(code.slice(start));
    return { tags, ends, opaque, templates, source: parts.join("") };
}
// `disabled ? undefined : save` wires save, so the flag and an empty first branch are read past.
// An arrow or an assignment before the `?` means the ternary belongs to the handler's own work.
const FLAG = /^(?:[^;{}?,()[\]=!<>]|\([^()]*\)|\[[^[\]]*\]|(?:={2,3}|[!<>]={1,2})(?!=)|[!<>](?!=)|\?[.?])+\?(?![.?:])\s*(?:(?:undefined|null|\(\s*\)\s*=>\s*\{\s*\})\s*:\s*)?/;
// open ? close() : show() names close. A line end inside the condition starts another statement.
function pastCondition(body) {
    const flag = FLAG.exec(body.slice(0, 500))?.[0].trimEnd();
    if (!flag || /\n\s*[^\s?]/.test(flag)) {
        return body;
    }
    const branch = body.slice(flag.length).trimStart();
    // a ? inside a string, or Swift's optional call save?()
    if ((flag.match(/["'`]/g) ?? []).length % 2 || (/[\w$)\]]\?$/.test(flag) && branch.startsWith("("))) {
        return body;
    }
    const work = branch.replace(/^\(\s*/, "");
    if (/^(?:const|final|late|let|va[lr])\s|\b(?:as|try)\?$/.test(flag) || !/^(?!(?:true|false|nil|new|void 0)\b)[!A-Za-z_$]/.test(work)) {
        return body;
    }
    return work;
}
// valueAfter stops at a Dart closure's parameter list, so read past it here (issue #1355)
function closureBody(code, at) {
    const head = /^\([^()]*\)\s*(?:async\s*)?(?:=>|\{)\s*/.exec(code.slice(at, at + 200));
    if (!head) {
        return null;
    }
    return code.slice(at + head[0].length, at + 200);
}
// index past the type arguments of a tag, <Form.Item<FieldType> name="user">, or `at` without any
function afterTypeArguments(code, at) {
    if (code[at] !== "<") {
        return at;
    }
    let depth = 0;
    // the > of an arrow type or inside a string type closes nothing
    for (const m of code.slice(at, at + 500).matchAll(/"[^"\n]*"|'[^'\n]*'|=>|[<>]/g)) {
        if (m[0] === "<") {
            depth++;
        }
        if (m[0] === ">" && --depth === 0) {
            return at + m.index + 1;
        }
    }
    return at;
}
function routeTagProps(code, from, prop = "path", ends) {
    // the whole attribute name: `data-name=` is not `name=` (issue #1632)
    const attribute = new RegExp(String.raw `(?:^|\s)(?:(?:v-bind:|:)?${prop}|\[(?:attr\.)?${prop}\])\s*=\s*$`);
    const before = { test: (text) => attribute.test(text.slice(-200)) };
    let top = "";
    let depth = 0;
    let q = "";
    let keepQ = false;
    let keepBrace = false;
    for (let i = from; i < code.length; i++) {
        const ch = code[i];
        if (q) {
            if (keepQ)
                top += ch;
            if (ch === "\\") {
                if (keepQ && i + 1 < code.length)
                    top += code[i + 1];
                i++;
                continue;
            }
            if (ch === q) {
                q = "";
                keepQ = false;
            }
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            keepQ = (depth === 0 && before.test(top)) || keepBrace;
            if (keepQ)
                top += ch;
            q = ch;
            continue;
        }
        if (ch === "{") {
            const end = ends?.get(i);
            if (end !== undefined) {
                top += depth === 0 && before.test(top) ? code.slice(i, end + 1) : " ";
                i = end;
                continue;
            }
            if (depth === 0) {
                keepBrace = before.test(top);
            }
            if (keepBrace)
                top += ch;
            depth++;
            continue;
        }
        if (ch === "}") {
            if (depth > 0) {
                depth--;
                if (keepBrace) {
                    top += ch;
                    if (depth === 0)
                        keepBrace = false;
                }
                else if (depth === 0) {
                    // JSX allows `component={Home}name="Home"`: keep the props apart once the value is dropped
                    top += " ";
                }
            }
            continue;
        }
        if (depth === 0) {
            if (ch === ">") {
                return { top, end: i };
            }
            top += ch;
        }
        else if (keepBrace) {
            top += ch;
        }
    }
    return null;
}
// #1774: read the final top-level writes to an object-valued router prop. Nested
// query/params objects are not destinations, and an unknown write can override one.
function objectLinkValue(value) {
    if (value.length > BRACE_LIMIT)
        return null;
    const object = /^\s*\{([\s\S]*)\}\s*$/.exec(value);
    if (!object)
        return null;
    const body = object[1];
    const destinations = new Map();
    let depth = 0;
    let start = 0;
    const readEntry = (end) => {
        const entry = body.slice(start, end).trim();
        if (/^(?:\.\.\.|(?:(?:get|set|async)\s+|(?:async\s*)?\*\s*)?\[)/.test(entry)) {
            destinations.clear();
        }
        else {
            const key = /^(?:(?:get|set|async)\s+|(?:async\s*)?\*\s*)?(?:(name|path|pathname|to)|"(name|path|pathname|to)"|'(name|path|pathname|to)')(?=\s*(?:[:(]|$))/.exec(entry);
            if (!key)
                return;
            const literal = /^\s*:\s*(["'`])([^"'\x60\s{}\\]+)\1(?:\s+(?:as|satisfies)\s+[\w$.]+(?:<\s*(?:[\w$.]+|"[^"\n]*"|'[^'\n]*')\s*>)?)?\s*$/.exec(entry.slice(key[0].length));
            destinations.set(key[1] ?? key[2] ?? key[3], literal?.[2] ?? null);
        }
    };
    for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (ch === '"' || ch === "'" || ch === "`") {
            for (i++; i < body.length; i++) {
                if (body[i] === "\\")
                    i++;
                else if (body[i] === ch)
                    break;
            }
        }
        else if (ch === "/" && regexInExpression(body, i)) {
            i = skipRegex(body, i) - 1;
        }
        else if ("{[(".includes(ch))
            depth++;
        else if ("}])".includes(ch)) {
            if (--depth < 0)
                return null;
        }
        else if (ch === "," && depth === 0) {
            readEntry(i);
            start = i + 1;
        }
    }
    if (depth !== 0)
        return null;
    readEntry(body.length);
    // Router-specific precedence is unknown: do not guess from key order.
    const [first, ...others] = destinations.values();
    return first != null && others.every((value) => value === first) ? first : null;
}
const CONSTANT = String.raw `(?!(?:Astro|URL|import|window)\b)(?:(?:[\w$]+\.)*[A-Z][A-Z\d_]+(?:\.[\w$]+)*|[A-Z][\w$]*(?:\.[\w$]+)+|[\w$]*(?:[cC]onfig|[cC]onstants|[lL]inks|[pP]aths|[rR]outes|[uU]rls)(?:\.[\w$]+)+)(?![\w$])(?:\s*\((?:[^()"'\x60]|\([^()]*\))*\))?`;
const PICKED = new RegExp(String.raw `(^|\?\??|\|\||:)[\s(]*(?:(["'\x60])([^"'\x60\s{}\\]+)\2|([A-Za-z_$][\w$.]*)\s*\(\s*(["'\x60])([^"'\x60\s{}\\]+)\5((?:\s*,(?:[^()]|\([^()]*\))*)?)\s*\)|(${CONSTANT}))\s*(?:as\s+[\w$.]+\s*)?(?=[\s)]*(?:$|as\s|\?\?|\|\||:))`, "g");
function pickedDestinations(value, isRaw = false) {
    const found = [];
    if (value.length > 1000 || /\)\s*\+|(?<!\|)\|(?!\|)/.test(value)) {
        return found;
    }
    for (const m of value.matchAll(PICKED)) {
        let before = value.slice(0, m.index).replace(/(["'`])(?:(?!\1)[^\\]|\\[\s\S])*\1/g, "0");
        for (let left; left !== before;) {
            left = before;
            before = left.replace(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g, "0");
        }
        const isRead = m[1] === "" && (m[3] || /^(?:route|url)$/.test(m[4]) || (isRaw && m[8]));
        if (!isRead && m[3] !== "#" && !/[[{]|[\w$)\]]\s*\(/.test(before)) {
            const page = /^\s*,\s*(["'`])([^"'`\s{}\\]+)\1/.exec(m[7])?.[2];
            found.push(m[3] ?? m[8]?.replace(/\s*\([\s\S]*$/, "") ?? (/^(?:[/#]|[a-z][\w+.-]*:)/i.test(m[6]) ? m[6] : `${m[4]}('${page ? `${m[6]}', '${page}` : m[6]}')`));
        }
    }
    return found;
}
// #1801: stay inside Angular route arrays and their children; an unrelated
// settings object's redirectTo key is not part of the wiring.
function angularRedirects(code, file, add) {
    const spans = new Map();
    const literals = stringLiterals(code, "js", { skipJsRegex: true, regexSpans: spans });
    const literalStarts = new Set();
    for (const lit of literals) {
        spans.set(lit.start, lit.from + lit.contents.length + Number(Boolean(lit.closed)));
        if (lit.closed)
            literalStarts.add(lit.from);
    }
    const angularSource = /(?:^|[./\\-])(?:routes|routing)(?:\.module)?\.[cm]?[jt]sx?$/.test(file)
        || literals.some((lit) => lit.contents === "@angular/router");
    // A local alias counts only if it imports Angular's Routes, not an application type.
    const routesTypes = new Set(["Routes"]);
    for (const m of code.matchAll(/\bimport\s+(?:type\s+)?\{([^{}]*)\}\s*from\s*(["'])@angular\/router\2/dg)) {
        if (!literalStarts.has(m.indices[2][0] + 1))
            continue;
        for (const specifier of m[1].split(",")) {
            const alias = /^\s*(?:type\s+)?Routes\s+as\s+([A-Za-z_$][\w$]*)\s*$/.exec(specifier);
            if (alias)
                routesTypes.add(alias[1]);
        }
    }
    const routeArrays = new Set();
    for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::\s*([A-Za-z_$][\w$]*(?:\s*\[\s*\])?))?\s*=\s*(\[)/dg)) {
        const type = m[2];
        const isRoutes = type ? routesTypes.has(type) || /^Route\s*\[\s*\]$/.test(type)
            : angularSource && /^(?:routes|[\w$]+Routes)$/.test(m[1]);
        if (isRoutes)
            routeArrays.add(m.indices[3][0]);
    }
    if (angularSource) {
        for (const m of code.matchAll(/(?<![\w$.])(?:provideRouter|RouterModule\s*\.\s*for(?:Root|Child))\s*\(\s*(\[)/dg)) {
            routeArrays.add(m.indices[1][0]);
        }
    }
    if (!routeArrays.size)
        return;
    const children = new Set();
    for (const m of code.matchAll(/(?<=[{,])\s*(?:children|"children"|'children')\s*:\s*(\[)/dg)) {
        children.add(m.indices[1][0]);
    }
    const links = new Map();
    for (const m of code.matchAll(/(?<=[{,])\s*(redirectTo|"redirectTo"|'redirectTo')\s*:\s*(["'\x60])([^"'\x60\s{}\\]+)\2(?=\s*(?:as\s+const\s*)?[,}])/dg)) {
        if (literalStarts.has(m.indices[3][0]))
            links.set(m.indices[1][0], m[3]);
    }
    if (!links.size)
        return;
    const stack = [];
    for (let i = 0; i < code.length; i++) {
        const parent = stack.at(-1);
        if (parent?.route && links.has(i))
            add("link", links.get(i), i);
        if (spans.has(i)) {
            i = spans.get(i) - 1;
            continue;
        }
        const ch = code[i];
        if (ch === "[")
            stack.push({ close: "]", routeArray: routeArrays.has(i) || (parent?.route && children.has(i)) });
        else if (ch === "{")
            stack.push({ close: "}", route: parent?.routeArray });
        else if (ch === "(")
            stack.push({ close: ")" });
        else if (ch === parent?.close)
            stack.pop();
    }
}
function isMenuEntry(code, at) {
    let from = at - 1;
    for (let depth = 0; from > 0 && at - from < 500; from--) {
        if (code[from] === "{" && depth-- === 0) {
            break;
        }
        depth += code[from] === "}" ? 1 : 0;
    }
    if (code[from] !== "{" || !/(?:[[,]|\bpush\s*\()\s*$/.test(code.slice(Math.max(0, from - 100), from))) {
        return false;
    }
    let own = "";
    for (let i = from + 1, depth = 0; i < code.length && i < from + 1000; i++) {
        if (code[i] === "}" && depth-- === 0) {
            break;
        }
        depth += code[i] === "{" ? 1 : 0;
        own += depth === 0 ? code[i] : " ";
    }
    return /(?<![\w$.-])(?:label|name|text|title)\s*:/.test(own);
}
function isObjectLiteral(code, open, end) {
    const before = code.slice(Math.max(0, open - 200), open);
    const after = code.slice(end + 1, end + 201);
    if (!/(?:[([,:?]|(?<![=!<>])=\s*\{?|&&|\|\||\?\?|\breturn)\s*$/.test(before) || /(?:\btype\s+[\w$]+\s*(?:<[^{}]*>\s*)?=|\b(?:computed|methods|props|watch)\s*:)\s*$/.test(before)) {
        return false;
    }
    const isPattern = /^\s*(?:=(?![=>])|\)\s*(?::\s*[A-Za-z][\w$.<>[\]|& ]*)?(?:=>|\{))/.test(after) || (/^\s*:/.test(after) && !/\?\s*$/.test(before));
    return !isPattern;
}
// the arguments of a Ruby call, split at the commas outside brackets and strings
function rubyArguments(text) {
    const args = [""];
    let depth = 0;
    for (const [part] of text.matchAll(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[\s\S]/g)) {
        depth += "([{".includes(part) ? 1 : 0;
        depth -= ")]}".includes(part) ? 1 : 0;
        // the parenthesis that closes the call
        if (depth < 0) {
            break;
        }
        if (part === "," && depth === 0) {
            args.push("");
            continue;
        }
        args[args.length - 1] += part;
    }
    return args.map((arg) => arg.trim());
}
// orders_path, or shop.orders_url of a mounted engine
const RAILS_ROUTE = /^(?:[A-Za-z_]\w*\.)?[a-z_]\w*_(?:path|url)(?![\w?!])/;
// where link_to "Home", root_path or form_with url: "/search" goes; a computed address is left out
function railsTarget(method, args, hasBlock) {
    const isOption = (arg) => /^(?:[A-Za-z_]\w*:(?!:)|["'][^"']*["']:|:\w+\s*=>)/.test(arg);
    let target = args[0];
    if (/^form_(?:with|for)$/.test(method)) {
        target = args.map((arg) => /^(?:url:|:url\s*=>)\s*([\s\S]+)/.exec(arg)?.[1]).find(Boolean);
    }
    // with a block the text is inside it, so the address comes first
    if (/_to$|_current$/.test(method) && !hasBlock) {
        target = args[1];
    }
    if (!target || isOption(target)) {
        return null;
    }
    const helper = RAILS_ROUTE.exec(target)?.[0];
    if (helper) {
        const rest = target.slice(helper.length).trim();
        // orders_path, orders_path(id) or orders_path id
        const isWhole = rest === "" || (rest[0] === "(" && closeParen(rest, 0) === rest.length) || /^(?!(?:and|or|if|unless|rescue)\b)[\w@:"'][^+?|]*$/.test(rest);
        return isWhole ? helper : null;
    }
    return /^(["'])((?:\/|#(?![{@$])|[a-z][a-z+.-]*:)(?:(?!\1|#[{@$])[^\\\s])*)\1$/.exec(target)?.[2] ?? null;
}
function dartAddress(code, from) {
    const text = code.slice(from, from + 600);
    const whole = /^(?:Uri\s*\.\s*parse\s*\(\s*)?(["'])((?:https?|mailto|tel|sms):[^"'\s$\\]+)\1(?=\s*[,);](?!\s*\.))/.exec(text);
    if (whole) {
        return whole[2];
    }
    const page = /^Uri\s*\.\s*(https?)\s*\(\s*(["'])([^"'\s$\\]+)\2\s*,\s*(["'])\/?([^"'\s$\\]*)\4\s*[,)]/.exec(text);
    if (page) {
        return `${page[1]}://${page[3]}/${page[5]}`;
    }
    const made = /^Uri\s*\(\s*scheme\s*:\s*(["'])(\w+)\1\s*,\s*(?:host\s*:\s*(["'])([^"'\s$\\]+)\3\s*,\s*)?path\s*:\s*(["'])\/?([^"'\s$\\]+)\5\s*[,)]/.exec(text);
    return made ? `${made[2]}:${made[4] ? `//${made[4]}/` : ""}${made[6]}` : null;
}
const OPENED_NAME = new RegExp(String.raw `^(?:${CONSTANT}|(?:URL)?\.[a-z]\w*|k[A-Z]\w*)$`);
const KEPT_ADDRESS = /^(?:(?:URL|(?:android\.net\.)?Uri\s*\.\s*parse)\s*\(\s*(?:string\s*:\s*)?)?(?:(["'`])([a-zA-Z][a-zA-Z\d+.-]*:(?:(?!\1)[^\s\\$])+)\1|([A-Z]\w*(?:\.\w+)+))(?:\s*\.\s*toUri\s*\(\s*\))?[ \t]*(?:[,;\n]|$|as\b|\)[ \t]*[!?]?(?!\s*[.(]))/;
function openedByName(each, code, call, add, options = {}) {
    const kept = options.kept ?? /(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?::\s*\w+\s*[?!]?\s*)?=\s*(?=["'`A-Za])/;
    const constant = options.constant ?? OPENED_NAME;
    const address = options.address ?? ((at) => {
        const found = KEPT_ADDRESS.exec(code.slice(at, at + 600));
        return found && (found[2] ?? found[3]);
    });
    const addresses = new Map();
    each(kept, (m) => {
        const value = address(m.index + m[0].length);
        if (value) {
            addresses.set(m[1], addresses.get(m[1]) ?? []);
            addresses.get(m[1]).push({ at: m.index, value });
        }
    });
    each(call, (m) => {
        const at = m.index + m[0].length;
        const found = /^(?:(?:[sS]elf|this)\s*\.\s*)?(\.?[A-Za-z_$][\w$]*(?:\.[\w$]+)*?)(?:\s*\.\s*toUri\s*\(\s*\))?\s*!?\s*[,)](\s*[!?]?\s*\.)?/.exec(code.slice(at, at + 200));
        const isCut = found?.[2] && /(?:\bstring\s*:|\bparse\s*\()\s*$/.test(m[0]);
        const name = isCut ? null : found?.[1];
        const values = name && addresses.get(name);
        while (values?.length > 1 && values[1].at < m.index) {
            values.shift();
        }
        const word = name?.replace(/\W/g, "\\$&");
        const parameter = values && new RegExp(String.raw `(?<![\w$.])(?:${word}\s*:\s*(?:URL|Uri|[sS]tring)\b(?!\s*[?!]?\s*=)|(?:URL|Uri|String)\s+${word}\s*[,)])|\(\s*${word}\s*\)\s*=>`);
        if (values ? !parameter.test(code.slice(Math.max(values[0].at, at - 2000), at)) : name && constant.test(name)) {
            add("link", values?.[0].value ?? name, m.index);
        }
    });
}
// the parameters of a Kotlin lambda: { checked -> vm.set(checked) }, { view, on: Boolean -> ... }
const KOTLIN_PARAMS = /^\s*(?:[A-Za-z_]\w*\s*(?::\s*[\w.?]+\s*)?(?:,\s*[A-Za-z_]\w*\s*(?::\s*[\w.?]+\s*)?)*)?->/;
const SVG_DEFINITION = /^(?:(?:[lL]inear|[rR]adial)Gradient|[cC]lipPath|mask|filter|pattern|marker)$/;
const SVG_SHAPE = /^(?:svg|g|path|rect|circle|ellipse|line|poly(?:gon|line)|text|tspan|use|image)$/;
const EXPORTED_ID = /^(?:Artboard|Bitmap|Combined-Shape|Ellipse|Fill|Frame|Group|Layer|Line|Oval|Page|Path|Polygon|Rectangle|Shape|Star|Stroke|Triangle|Union|Vector)(?:[ _-]\d+)?(?:[ _-]Copy(?:[ _-]\d+)?)?$/;
const SWIFT_PARAMS = /^\s*(?:(?:@[A-Z]\w*|\[[^\]]*\])\s*)*(?:\([^()]*\)|[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)?\s*(?:->\s*[\w.?]+\s*)?\bin\s+/;
const callsTo = (names) => names.map((name) => name.replace(/\$/g, "\\$&").replace(/\(\)/g, "\\s*\\(\\s*\\)").split(".").join("\\s*\\.\\s*")).join("|");
const OPENS_PATH = new RegExp(`(?<![\\w$.]|\\.\\s+)(?:window\\s*\\.\\s*)?(?:${callsTo([
    ...["Response.redirect", "FlowRouter.go", "highway.redirect", "smoothState.load", "pjax.loadUrl", "pjax.load", "$.mobile.changePage", "up.visit", "swup.load"],
    ...["InAppBrowser.open", "cordova.InAppBrowser.open", "nw.Shell.openExternal", "nw.Window.open", "webview.loadURL"],
    ...["browserHistory", "hashHistory", "memoryHistory", "createBrowserHistory()", "createHashHistory()", "createMemoryHistory()", "useHistory()", "useRouter()"].flatMap((name) => [`${name}.push`, `${name}.replace`]),
    "useNavigate()",
])})\\s*\\(\\s*["'\`]([^"'\`\\s]+)["'\`](?=\\s*(?:as\\s[^,()]{1,80})?[,)])`);
const OPENS_OPTIONS = new RegExp(`(?<![\\w$.]|\\.\\s+)(?:${callsTo([
    ...["chrome.tabs.create", "chrome.tabs.update", "chrome.windows.create", "chrome.windows.update", "chrome.identity.launchWebAuthFlow"],
    ...["browser.tabs.create", "browser.tabs.update", "browser.windows.create", "browser.windows.update", "browser.identity.launchWebAuthFlow"],
    ...["Browser.open", "Plugins.Browser.open", "Capacitor.Plugins.Browser.open", "SafariViewController.show", "swup.loadPage", "up.render", "up.navigate", "up.layer.open"],
])})\\s*\\(\\s*(?:(?:[^,{}()"'\`]+|"[^"\n]*"|'[^'\n]*'),\\s*)?\\{(?:[^{}]*,)?\\s*url\\s*:\\s*(["'\`])((?:(?!\\1)\\S)+)\\1(?!\\s*[+.])`);
function extract(text, file) {
    const stack = stackForFile(file);
    if (!stack)
        return [];
    const code = blankComments(blankTemplateComments(text, file), commentStack(file, stack), file);
    const items = [];
    const starts = [0];
    for (let i = 0; i < code.length; i++)
        if (code[i] === "\n")
            starts.push(i + 1);
    const lineOf = (index) => {
        let lo = 0;
        let hi = starts.length - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (starts[mid] <= index)
                lo = mid;
            else
                hi = mid - 1;
        }
        return lo + 1;
    };
    const add = (kind, value, index) => {
        const v = String(value || "").trim();
        if (v && v.length <= 200 && !/\$\{|\{\{/.test(v))
            items.push({ kind, value: v, line: lineOf(index) });
    };
    const each = (re, fn, source = code) => {
        const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
        for (let m; (m = g.exec(source));) {
            fn(m);
            if (m[0] === "")
                g.lastIndex++;
        }
    };
    // In JavaScript, confirm href candidates against the JSX attribute walk below.
    const jsxHrefs = new Map();
    const addHref = (m, url) => {
        if (stack === "js" && m[0].startsWith("href"))
            jsxHrefs.set(m.index, url);
        else
            add("link", url, m.index);
    };
    each(/(?<![\w:-])(?:href|to|routerLink|:href|:to|v-bind:href|v-bind:to|x-bind:href|x-bind:to)\s*=\s*(?:(["'`])([^"'`\s{}]+)\1|\{\s*(["'`])([^"'`\s{}]+)\3(?!\s*[+.]))/, (m) => addHref(m, m[2] ?? m[4]));
    each(/(?<![\w:-])(?:(?:v-bind:|x-bind:|:)(?:href|to)|\[(?:attr\.)?href\])\s*=\s*(?:"\s*'([^'\s{}]+)'\s*"|'\s*"([^"\s{}]+)"\s*')/, (m) => add("link", m[1] ?? m[2], m.index));
    // a phone number or a file name can hold a space: href="tel:+1 555 123 4567", href="/My CV.pdf"
    if (stack === "js" || stack === "web") {
        each(/(?<![\w:.-])href\s*=\s*(?:"([^"`<>{}\n]+)"|'([^'`<>{}\n]+)'|\{\s*(?:"([^"`<>{}\n]+)"|'([^'`<>{}\n]+)')\s*\})/, (m) => {
            const url = m[1] ?? m[2] ?? m[3] ?? m[4];
            // '<a href="#' + id + '">' is put together from strings, so its value is not known
            if (/\s/.test(url) && !/["']\s*[+.]|[+.]\s*["']/.test(url)) {
                addHref(m, url);
            }
        });
    }
    // Django names the page with a tag, href="{% url 'home' %}", and Flask with url_for('home')
    if (stack === "web" && !/\.blade\.php$/i.test(file)) {
        const linkAttr = String.raw `(?<![\w:.-])(?:href|action|formaction|(?:data-)?hx-(?:get|post|put|patch|delete))\s*=\s*(?:["']\s*)?`;
        const tail = String.raw `([^"'\s{}<>]+)?`;
        // {% url 'home' as link %} only fills a variable, and 'home'|add:x is computed
        each(new RegExp(String.raw `${linkAttr}\{%-?\s*url\s+(["'])([^"'\n]+)\1(?=[\s%-])(?!(?:(?!%\})[^\n]){0,300}?\sas\s+\w+\s*-?%\})(?:(?!%\})[^\n]){0,300}%\}${tail}`), (m) => add("link", `url '${m[2]}'${m[3] ?? ""}`, m.index));
        each(new RegExp(String.raw `${linkAttr}\{\{-?\s*url_for\s*\(\s*(["'])([^"'\n]+)\1\s*[,)][^{}]{0,300}\}\}${tail}`), (m) => add("link", `url_for('${m[2]}')${m[3] ?? ""}`, m.index));
    }
    // Laravel names the page: href="{{ route('home') }}", :href="route('home')", action="{{ url('/login') }}"
    // and Inertia pages write href={route("home")} and form.post(route('login'))
    if (/\.(?:blade\.php|vue|svelte|[jt]sx?)$/i.test(file)) {
        each(/(?<![\w$])(?:visit|get|post|put|patch|delete|submit)\s*\(\s*(?:["'](?:get|post|put|patch|delete)["']\s*,\s*)?route\s*\(\s*(["'`])([^"'`\s$]+)\1\s*[,)]/, (m) => add("link", `route('${m[2]}')`, m.index));
        each(/(?<![\w:-])(?:v-bind:|:)?(?:href|action)\s*=\s*["'{]\s*(?:\{\{\s*)?(route|url)\s*\(\s*(["'])([^"'\n]+)\2\s*[,)](?:\s*\}\}([^"'\s{}]+))?/, (m) => add("link", `${m[1]}('${m[3]}')${m[4] ?? ""}`, m.index));
    }
    // Rails builds its links and forms in Ruby: <%= link_to "Home", root_path %>, <%= button_to "Delete", order_path(order) %>
    if (/\.html\.erb$/i.test(file)) {
        each(/<%(?!#|%)[-=]{0,2}((?:(?!<%)[\s\S])*?)-?%>/, (tag) => {
            const hasBlock = /\bdo\s*(?:\|[^|]*\|\s*)?$/.test(tag[1]);
            const ruby = tag[1].replace(/\bdo\s*(?:\|[^|]*\|\s*)?$/, "").replace(/\s(?:if|unless)\s[^"'\n]{0,200}$/, "");
            const start = tag.index + tag[0].indexOf(tag[1]);
            // a helper named in a comment or a plain string is not called
            const calls = ruby.replace(/(["'])(?:(?!\1)[^\\]|\\[\s\S])*(\1?)|#[^\n]*/g, (part, quote, end) => ((quote && !end) || part.includes("#{") ? part : part[0].padEnd(part.length)));
            for (const call of calls.matchAll(/(?<![\w.:"'])(link_to|link_to_unless_current|button_to|form_with|form_for|form_tag)(?:\s*\(|\s+)/g)) {
                const target = railsTarget(call[1], rubyArguments(ruby.slice(call.index + call[0].length).slice(0, 1000)), hasBlock);
                if (target) {
                    add("link", target, start + call.index);
                }
            }
        });
        each(/(?<![\w:.-])(?:href|action)\s*=\s*["']\s*<%=((?:(?!<%)[^\n])*?)-?%>/, (m) => add("link", railsTarget("href", [m[1].trim()], false), m.index));
    }
    // htmx declares its request endpoint as an attribute (issue #1755): hx-get, hx-post, hx-put,
    // hx-patch and hx-delete. The attribute names the URL exactly as href or action does.
    // #1767: htmx reads the data- prefixed form too (data-hx-post), which keeps the markup valid HTML;
    // a longer attribute name (x.data-hx-post, x-hx-post) is not htmx's
    each(/(?<![\w:.-])(?:data-)?hx-(?:get|post|put|patch|delete)\s*=\s*(?:(["'`])([^"'`\s{}]+)\1|\{\s*(["'`])([^"'`\s{}]+)\3(?!\s*[+.]))/, (m) => add("link", m[2] ?? m[4], m.index));
    // <meta http-equiv="refresh" content="0;url=/login"> sends the browser to a page.
    each(/<meta\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi, (m) => {
        if (!/\bhttp-equiv\s*=\s*["']refresh["']/i.test(m[0])) {
            return;
        }
        const dest = /\bcontent\s*=\s*["'][^"']*?\burl\s*=\s*([^"'\s;>]+)/i.exec(m[0]);
        if (dest) {
            add("link", dest[1], m.index);
        }
    });
    each(/<(?:(?:iframe|frame|embed|webview)\s(?:[^<>"'{}]|"[^"]*"|'[^']*'){0,500}?(?<![\w:.-])src|object\s(?:[^<>"'{}]|"[^"]*"|'[^']*'){0,500}?(?<![\w:.-])data)\s*=\s*(?:(["'])([^"'\s<>{}]+)\1|\{\s*(["'])([^"'\s{}]+)\3\s*\})/, (m) => add("link", m[2] ?? m[4], m.index));
    each(/(?<![\w:.-])up-href\s*=\s*(?:(["'`])([^"'`\s{}]+)\1|\{\s*(["'`])([^"'`\s{}]+)\3(?!\s*[+.]))/, (m) => add("link", m[2] ?? m[4], m.index));
    // <turbo-frame src="/orders"> and <%= turbo_frame_tag "orders", src: orders_path %> load a page; a link names the frame it fills
    if (stack === "web") {
        each(/<turbo-frame\s(?:[^<>"']|"[^"]*"|'[^']*'){0,500}?(?<![\w:.-])src\s*=\s*(["'])([^"'\s<>{}]+)\1/, (m) => add("link", m[2], m.index));
        each(/(?<![\w:.-])data-turbo-frame\s*=\s*(["'])([\w:.-]+)\1/, (m) => add("link", `turbo-frame ${m[2]}`, m.index));
        if (/\.erb$/i.test(file)) {
            each(/\bturbo_frame_tag\b(?:(?!%>)[\s\S]){0,300}?\bsrc:\s*(?:([a-z]\w*_(?:path|url))\b|(["'])([^"'\s#]+)\2)/, (m) => add("link", m[1] ?? m[3], m.index));
            each(/(?<![\w:.-])(?:turbo_frame:|["']?turbo-frame["']?\s*(?::|=>))\s*(?::([a-z_]\w*)|(["'])([\w:.-]+)\2)/, (m) => add("link", `turbo-frame ${m[1] ?? m[3]}`, m.index));
        }
    }
    // htmx.ajax("GET", "/users") names the same endpoint as hx-get="/users".
    // The URL must be the whole argument, so "/users/" + id records nothing, and
    // another object's ajax is not htmx's.
    each(/(?<![\w$.]|\.\s+)htmx\s*\.\s*ajax\s*\(\s*["'`](?:get|post|put|patch|delete)["'`]\s*,\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/i, (m) => add("link", m[1], m.index));
    // a bound [routerLink] value starting with `[` is Angular's array form, read below (issue #1623)
    each(/(?<![\w:-])\[routerLink\]\s*=\s*(?:(["'`])([^"'`\s{}[][^"'`\s{}]*)\1|\{\s*(["'`])([^"'`\s{}[][^"'`\s{}]*)\3(?!\s*[+.]))/, (m) => add("link", m[2] ?? m[4], m.index));
    // Phoenix writes a checked path, navigate={~p"/orders"}, and binds an input to a form, field={@form[:email]}
    if (/\.heex$/i.test(file)) {
        each(/(?<![\w:.-])(?:(?:navigate|patch)\s*=\s*\{\s*(?:~p)?|(?:href|action)\s*=\s*\{\s*~p)"([^"\s#{}]+(?:#(?!\{)[^"\s#{}]*)?)"\s*\}/, (m) => add("link", m[1], m.index));
        each(/(?<![\w:.-])(?:navigate|patch)\s*=\s*(["'])((?:(?!\1)[^\s{}])+)\1/, (m) => add("link", m[2], m.index));
        each(/(?<![\w:.-])field\s*=\s*\{\s*@?[a-z_][\w.]*\[\s*:([a-z_]\w*[?!]?)\s*\]\s*\}/, (m) => add("field", m[1], m.index));
    }
    each(/(?<![\w:-])\[(?:routerLink|(?:attr\.)?href)\]\s*=\s*(?:"([^"]+)"|'([^']+)')/, (m) => {
        for (const url of pickedDestinations(m[1] ?? m[2], m[0].startsWith("[routerLink"))) {
            add("link", url, m.index);
        }
    });
    // #1623: [routerLink]="['/orders', id]" links to its first quoted segment
    each(/(?<![\w:-])\[routerLink\]\s*=\s*["']\s*\[\s*["'`]([^"'`\s{}]+)["'`]/, (m) => add("link", m[1], m.index));
    // #1775: a bound string literal, [routerLink]="'/settings'", is the plain path, as [formControlName] reads it;
    // an expression like "base + '/edit'" is not
    each(/(?<![\w:-])\[routerLink\]\s*=\s*(?:"\s*'([^'\s{}]+)'\s*"|'\s*"([^"\s{}]+)"\s*')/, (m) => add("link", m[1] ?? m[2], m.index));
    each(/(?:(?<!\bup\s{0,3}\.\s{0,3})\b(?:navigate|navigateByUrl|navigateTo|navigateRoot|navigateBack|createUrlTree)|(?<![\w$])(?:\$?\w*[Rr]outer|navigation|history)\s*\??\.\s*(?:push|replace))\s*\(\s*\[?\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    // Inertia visits a page with router.visit, Inertia.visit and this.$inertia.visit.
    // The string must be the whole URL, so "/users/" + id records nothing, and
    // another object's visit (supervisor.visit) is not Inertia's.
    each(/(?<![\w$.]|\.\s+)(?:router|Inertia|(?:this\s*\.\s*)?\$inertia)\s*\.\s*visit\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.]|\.\s+)(?:Inertia|(?:this\s*\.\s*)?\$inertia)\s*\.\s*(?:get|post)\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.]|\.\s+)(?:Inertia|(?:this\s*\.\s*)?\$inertia)\s*\.\s*(?:put|patch|delete)\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    // Hotwire visits a page with Turbo.visit and window.Turbo.visit.
    // The string must be the whole URL, so "/users/" + id records nothing, and
    // another object's visit is not Turbo's.
    each(/(?<![\w$.]|\.\s+)(?:window\s*\.\s*)?(?:Turbo|turbo)\s*\.\s*visit\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    // Turbolinks.visit("/login") is the same page change as Turbo.visit, from the older library.
    // The string must be the whole URL, so "/users/" + id records nothing, and
    // another object's visit is not Turbolinks'.
    each(/(?<![\w$.]|\.\s+)(?:window\s*\.\s*)?Turbolinks\s*\.\s*visit\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    // Barba.js moves the page with barba.go("/about").
    // The string must be the whole URL, so "/users/" + id records nothing, and
    // another object's go is not Barba's.
    each(/(?<![\w$.]|\.\s+)barba\s*\.\s*go\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    // jQuery-pjax loads a page with $.pjax({ url: "/users" }).
    // The string must be the whole URL, so "/users/" + id records nothing, and
    // another object's pjax is not jQuery's.
    each(/(?<![\w$.]|\.\s+)\$\s*\.\s*pjax\s*\(\s*\{(?:[^{}]*,)?\s*url\s*:\s*(["'`])((?:(?!\1)\S)+)\1(?!\s*[+.])/, (m) => add("link", m[2], m.index));
    // Ionic NavController.navigateForward("/login") is a page change.
    // The string must be the whole URL, so "/users/" + id records nothing.
    each(/(?<![\w$])navigateForward\s*\(\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    // Electron opens a page with shell.openExternal("https://...").
    // The string must be the whole URL, so a path built from parts records nothing.
    each(/(?<![\w$])shell\s*\.\s*openExternal\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(OPENS_PATH, (m) => add("link", m[1], m.index));
    each(/(?<![\w$])\w*[wW]in(?:dow)?\s*\.\s*(?:webContents\s*\.\s*)?loadURL\s*\(\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.]|\.\s+)page\s*\.\s*redirect\s*\(\s*(?:["'`][^"'`\s]+["'`]\s*,\s*)?["'`]([^"'`\s]+)["'`](?=\s*\))/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.]|\.\s+)setLocation\s*\(\s*["'`](~?\/[^"'`\s]*)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(OPENS_OPTIONS, (m) => add("link", m[2], m.index));
    each(/(?<![\w$.]|\.\s+)up\s*\.\s*replace\s*\(\s*["'`][^"'`]+["'`]\s*,\s*["'`]([^"'`\s]+)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.]|\.\s+)(?:navigate|redirect)\s*\(\s*\{\s*(?:to|pathname)\s*:\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    // React Navigation also takes StackActions.push("Order"), navigation.popTo("Cart") and <Link screen="Help">
    if (stack === "js") {
        each(/(?<![\w$.])(?:(?:Stack|Tab|Drawer)Actions\s*\.\s*(?:push|replace|popTo|jumpTo)|navigation\s*\??\.\s*(?:popTo|jumpTo|replaceParams))\s*\(\s*(["'`])([^"'`\s$]+)\1(?=\s*[,)])/, (m) => add("link", m[2], m.index));
        each(/<(?:Link|Button)\s(?:[^<>"'{}]|"[^"\n]*"|\{[^{}]*\}){0,300}?(?<![\w:.-])screen\s*=\s*(?:\{\s*)?(["'])([^"'\n]+)\1/, (m) => add("link", m[2], m.index));
    }
    // #1768: SvelteKit's redirect(303, "/login") passes the status first, and Next.js also has permanentRedirect.
    // Remix's redirectDocument is the same call with a full document navigation.
    // A member call is not one even with a space after the dot (res. redirect), and the path must be the
    // whole argument, so "/account/" + id records no prefix. #1795: a typed route cast, "/login" as Route, still is one.
    each(/(?<![\w$.]|\.\s+)(?:redirect|permanentRedirect|redirectDocument)\s*\(\s*(?:\d{3}\s*,\s*)?["'`](\/[^"'`\s]*)["'`](?=\s*(?:(?:as|satisfies)\s+[\w$]+(?:\.[\w$]+)*(?:\s*<(?:[^<>()]|<[^<>()]*>)*>)?\s*)?[,)])/, (m) => add("link", m[1], m.index));
    // Astro.redirect("/login") is a member call, so the redirect pattern above skips it on purpose
    // (res.redirect is Express). The path must be the whole argument.
    each(/(?<![\w$.]|\.\s+)Astro\s*\.\s*redirect\s*\(\s*["'`](\/[^"'`\s]*)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    // #1805: Next.js middleware redirects with NextResponse.redirect(new URL("/login", request.url));
    // the path is new URL's first argument and must be the whole of it, so a variable or
    // "/account/" + id records nothing, and another object's redirect is still not read
    each(/(?<![\w$.])NextResponse\s*\.\s*(?:redirect|rewrite)\s*\(\s*new\s+URL\s*\(\s*["'`](\/[^"'`\s]*)["'`](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.])(?:(?:window|document|parent|top|self)\s*\.\s*)?location\s*\.\s*(?:assign|replace)\s*\(\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.])(?:(?:window|document|parent|top|self)\s*\.\s*)?location\s*=(?!=)\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    // Symfony names the page: href="{{ path('order_list') }}", action="{{ url('login') }}#form"
    if (/\.twig$/i.test(file)) {
        each(/(?<![\w:.-])(?:href|action|formaction|(?:data-)?hx-(?:get|post|put|patch|delete))\s*=\s*["']\s*\{\{-?\s*(path|url)\s*\(\s*(["'])([^"'\n]+)\2\s*[,)](?:(?!\}\})[\s\S]){0,300}\}\}([^"'\s{}<>)][^"'\s{}<>]*(?![^"'\s<>]))?/, (m) => add("link", `${m[1]}('${m[3]}')${m[4] ?? ""}`, m.index));
    }
    // in markup the href pattern above already reads it; in a script that one only counts on a JSX tag
    if (stack === "js") {
        each(/(?<![\w$.]|\.\s+)(?:(?:window|document|globalThis|parent|top|self)\s*\.\s*)?location\s*\.\s*href\s*=(?!=)\s*(["'`])([^"'`\s]+)\1(?!\s*[+.])/, (m) => add("link", m[2], m.index));
    }
    each(/(?<![\w$.])(?:window\.)?history\s*\.\s*(?:pushState|replaceState)\s*\([^,()]+,[^,()]+,\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    each(/(?<![\w$.])window\s*\.\s*open\s*\(\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    const linkExpressions = [];
    if (stack === "js" && code.includes("redirectTo"))
        angularRedirects(code, file, add);
    // SvelteKit's goto, only where it comes from $app/navigation
    if (/["']\$app\/navigation["']/.test(code)) {
        each(/(?<![\w$.])goto\s*\(\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => add("link", m[1], m.index));
    }
    // Flutter's Navigator and go_router (issue #1354)
    if (stack === "dart") {
        const opens = String.raw `(?:\bNavigator\s*\.\s*(?:of\s*\([^()]*\)\s*\.\s*)?(?:pushNamed|pushReplacementNamed|pushNamedAndRemoveUntil|popAndPushNamed|restorablePushNamed)\s*\(\s*(?:\w+\s*,\s*)?|(?<![\w$.])(?:context|GoRouter\s*\.\s*of\s*\(\s*\w+\s*\))\s*\.\s*(?:go|goNamed|push|pushNamed|pushReplacement|pushReplacementNamed|replace|replaceNamed)\s*\(\s*`;
        each(new RegExp(String.raw `${opens})["']([^"'\s]+)["'](?=\s*[,)])`), (m) => add("link", m[1], m.index));
        each(new RegExp(String.raw `${opens}|(?<![\w$.]|\.\s+)Get\s*\.\s*(?:toNamed|offNamed|offAllNamed|offAndToNamed)\s*\(\s*)([A-Z]\w*\.(?!new\b)\w+|k[A-Z]\w*)(?=\s*[(,)])`), (m) => add("link", m[1], m.index));
        // Restorable variants accept type arguments; record only a complete first route argument.
        let typeArgEnds;
        const restorableArgs = /\(\s*(?:[A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*\s*,\s*)?(?:r(?:"([^"\s]+)"|'([^'\s]+)')|"([^"\s$]+)"|'([^'\s$]+)')(?=\s*[,)])/y;
        each(/\bNavigator\s*\.\s*(?:of\s*\([^()]*\)\s*\.\s*)?(?:restorablePushReplacementNamed|restorablePushNamedAndRemoveUntil|restorablePopAndPushNamed)\b/, (m) => {
            let i = m.index + m[0].length;
            while (i < code.length && /\s/.test(code[i]))
                i++;
            if (code[i] === "<") {
                if (!typeArgEnds) {
                    typeArgEnds = new Map();
                    const opens = [];
                    for (const token of code.matchAll(/[<>;(]/g)) {
                        if (token[0] === "<")
                            opens.push(token.index);
                        else if (token[0] === ">") {
                            if (opens.length)
                                typeArgEnds.set(opens.pop(), token.index + 1);
                        }
                        else
                            opens.length = 0;
                    }
                }
                i = typeArgEnds.get(i);
                if (i === undefined)
                    return;
                while (i < code.length && /\s/.test(code[i]))
                    i++;
            }
            restorableArgs.lastIndex = i;
            const args = restorableArgs.exec(code);
            const route = args && (args[1] ?? args[2] ?? args[3] ?? args[4]);
            if (route)
                add("link", route, m.index);
        });
        // MaterialPageRoute(builder: (_) => const OrderPage()); a widget that only wraps the page is not one
        each(/\b(?:Material|Cupertino)PageRoute\s*(?:<[^()]{0,80}>\s*)?\((?:[^(){}]|\([^()]*\)){0,200}?\bbuilder\s*:\s*\([^()]*\)\s*(?:=>|\{\s*return\b)\s*(?:const\s+)?([A-Z]\w*)\s*\(/, (m) => {
            if (!/^(?:Scaffold|SafeArea|Material|Theme|Builder|(?:Will)?PopScope|\w*Provider|ProviderScope)$/.test(m[1])) {
                add("link", m[1], m.index);
            }
        });
        // auto_route's context.pushRoute(const OrderRoute()) and go_router's OrderRoute(id: 1).go(context)
        each(/\.\s*(?:push|pushRoute|replace|replaceRoute|navigate|navigateTo|popAndPush|pushAndPopUntil)\s*(?:<[^()]{0,80}>\s*)?\(\s*(?:const\s+)?(?!(?:(?:Material|Cupertino)Page|(?:Raw|Cupertino)?Dialog|ModalBottomSheet|CupertinoModalPopup)Route\b)([A-Z]\w*Route)\s*\(/, (m) => add("link", m[1], m.index));
        each(/(?<![\w$.])([A-Z]\w*Route)\s*\((?:[^()]|\([^()]*\)){0,200}\)\s*\.\s*(?:go|push|replace|pushReplacement)\s*(?:<[^()]{0,80}>\s*)?\(\s*context\s*,?\s*\)/, (m) => add("link", m[1], m.index));
        // url_launcher opens a page with launchUrl(Uri.parse('https://...')) or launchUrlString('https://...')
        each(/(?<![\w$])(?:launchUrl\s*\(\s*Uri\s*\.\s*parse|launchUrlString)\s*\(\s*(?:"([^"\s$\\]+)"|'([^'\s$\\]+)')(?=\s*[,)](?!\s*\.))/, (m) => add("link", m[1] ?? m[2], m.index));
        each(/(?<![\w$])(?:Link\s*\(\s*uri\s*:|(?!can[LO])(?=_?(?:launch|open|[a-z]\w*(?:Launch|Open)))(\w+)\s*\()\s*(?:context\s*,\s*)?(?=["'U])/, (m) => {
            const at = m.index + m[0].length;
            const isRead = /^launchUrl(?:String)?$/.test(m[1]) && /^(?:Uri\s*\.\s*parse\s*\(\s*)?["']/.test(code.slice(at, at + 100));
            const address = !isRead && dartAddress(code, at);
            if (address) {
                add("link", address, m.index);
            }
        });
        openedByName(each, code, /(?<![\w$])(?!can[LO])(?:launch|_?(?:launch|open|[a-z]\w*(?:Launch|Open))\w*?(?:U[rR][lLiI]|Link|Browser)\w*)\s*\(\s*(?:context\s*,\s*)?(?:Uri\s*\.\s*parse\s*\(\s*)?/, add, {
            kept: /(?<![\w$.])([A-Za-z_]\w*)\s*=>?\s*(?=["']|Uri\b)/,
            address: (at) => dartAddress(code, at),
        });
        // showDialog(builder: (_) => const DeleteDialog()); Flutter's own widgets name no screen
        each(/\bshow(?:Adaptive|Cupertino|General)?(?:Dialog|ModalBottomSheet|ModalPopup|BottomSheet)\s*(?:<[^()]{0,80}>\s*)?\((?:[^(){}]|\([^()]*\)){0,300}?\b(?:builder|pageBuilder)\s*:\s*\([^()]*\)\s*(?:=>|\{\s*return\b)\s*(?:const\s+)?([A-Z]\w*)\s*\(/, (m) => {
            if (!/^(?:(?:Alert|Simple|CupertinoAlert)?Dialog|CupertinoActionSheet|Scaffold|SafeArea|Material|Theme|\w*Builder|(?:Will)?PopScope|\w*Provider|ProviderScope|Consumer|Column|Row|Stack|Center|Align|Padding|Container|SizedBox|Wrap|ListView|DraggableScrollableSheet|FractionallySizedBox|SingleChildScrollView|GestureDetector|InkWell|Card|ClipRRect|BackdropFilter|AnimatedPadding|AnimatedContainer|DecoratedBox|ConstrainedBox|Intrinsic\w+|Form|Text)$/.test(m[1])) {
                add("link", m[1], m.index);
            }
        });
        // #1769: GetX navigates by route name with Get.toNamed, offNamed, offAllNamed and offAndToNamed;
        // Get.to(SettingsPage()) takes a widget and names no route. Another object's Get (x.Get, x. Get) is not
        // GetX's; the string must be the whole argument ('/a' '/b' is one concatenated path) and a `$`
        // interpolation ('/user/$id') is not a route name.
        each(/(?<![\w$.]|\.\s+)Get\s*\.\s*(?:toNamed|offNamed|offAllNamed|offAndToNamed)\s*(?:<(?:[^<>()]|<[^<>()]*>)*>\s*)?\(\s*["']([^"'\s$]+)["'](?=\s*[,)])/, (m) => add("link", m[1], m.index));
    }
    // replace(R.id.container, CartFragment()), replace<CartFragment>(R.id.container) and CartDialog().show(fragmentManager, tag)
    if (stack === "kotlin") {
        const manager = String.raw `(?:\w+\s*\.\s*)?\w*[fF]ragmentManager\b`;
        each(/(?<![\w$])(?:replace|add)\s*(?:<\s*([A-Z]\w*)\s*>\s*\(\s*(?:R\.id\.|\w+\.id\b|[a-z]\w*Id\b)|\(\s*(?:R\.id\.\w+\s*,|(?:[\w.]+\.id|[a-z]\w*Id)\s*,(?=\s*[A-Z]\w*Fragment\b))\s*([A-Z]\w*)\s*(?:\.\s*newInstance\s*)?\()/, (m) => add("link", m[1] ?? m[2], m.index));
        each(new RegExp(String.raw `(?<![\w$.])([A-Z]\w*(?:Fragment|Dialog|Sheet))\s*(?:\.\s*\w+\s*)?\((?:[^()]|\([^()]*\)){0,300}\)\s*\.\s*show(?:Now)?\s*\(\s*${manager}`), (m) => add("link", m[1], m.index));
    }
    // react-hook-form's Controller, shadcn's FormField, Formik's Field and Ant Design's Form.Item name the field too;
    // so do React-Bootstrap's Form.Control, Form.Select and Form.Check (issue #1771), not its Form.Label or Form.Group;
    // Mantine's named PasswordInput, NumberInput and MultiSelect are fields too (issue #1798).
    let fieldUnclosed = false;
    let fieldEnd = -1;
    const word = String.raw `(?:Input(?:Text(?:[aA]rea)?|Number|Mask|O[tT][pP]|Phone)?|Select|Text[aA]rea|Checkbox|Radio|Switch|Combo[bB]ox|Listbox|Auto[cC]omplete|Slider|Rating|Picker|Upload|Password|Field|FormKit)(?:Field|Group)?`;
    const kebab = String.raw `(?:input|select|text-?area|checkbox|radio|switch|toggle|combobox|autocomplete|slider|range|rating|picker|upload|password|(?:text-?)?field)(?:-field|-group)?`;
    each(new RegExp(String.raw `<(?:(?:input|select|textarea|button|Button|Input|Select|Textarea|TextField|TextInput|Checkbox|CheckboxGroup|Radio|RadioGroup|Switch)\b|(?:[a-z]\w*\.(?:App)?Field|Form\.Item|Form\.Control|Form\.Select|Form\.Check|Controller|a-form-item)\b(?![.-])|(?:[A-Z]\w*)?${word}(?:\.(?:Root|Group|Field))?(?![\w-]|\s*\.)|(?!x-)[a-z]\w*(?:-\w+)*-${kebab}(?![\w-]))`), (m) => {
        if (fieldUnclosed || m.index < fieldEnd)
            return;
        const tag = routeTagProps(code, afterTypeArguments(code, m.index + m[0].length), "name");
        if (!tag) {
            fieldUnclosed = true;
            return;
        }
        // a TanStack field draws its input in the children prop, so the tags in it are read too
        if (!/^<[a-z]\w*\./.test(m[0])) {
            fieldEnd = tag.end;
        }
        const f = /(?:^|\s)(?:(?:v-bind:|:)?name|\[(?:attr\.)?name\])\s*=\s*(?:\{?\s*["'`]([^"'`]+)["'`]|"\s*'([^']+)'\s*"|'\s*"([^"]+)"\s*')/.exec(tag.top);
        if (f && (!/^<button$/i.test(m[0]) || /(?:^|\s)(?:v-bind:|:)?value\s*=/.test(tag.top))) {
            add("field", f[1] ?? f[2] ?? f[3], m.index);
        }
    });
    each(/(?<![\w-])(?:formControlName|v-model(?::[\w-]+)?(?:\.[\w]+)*|bind:value|bind:checked|bind:group)\s*=\s*\{?\s*["'`]?((?:[\w$.[\]]|(?<=\[)(?:'[^'"\n]*'|"[^'"\n]*")(?=\]))+)/, (m) => add("field", m[1], m.index));
    each(/(?<![\w-])\[formControlName\]\s*=\s*(?:"\s*'([^'\s{}]+)'\s*"|'\s*"([^"\s{}]+)"\s*')/, (m) => add("field", m[1] ?? m[2], m.index));
    // Livewire's wire:model.live="email" and Alpine's x-model="open" bind a field the same way
    if (stack === "web") {
        each(/(?<![\w:.-])(?:wire:model|x-model)(?:\.[\w-]+)*\s*=\s*(?:(["'])\s*([A-Za-z_$](?:[\w$.[\]]|\['[^'"\s]*'\])*)\s*\1|([A-Za-z_$][\w$.[\]]*)(?=[\s>/]))/, (m) => add("field", m[2] ?? m[3], m.index));
    }
    // TextField(controller: _email) keeps its text there; ReactiveTextField(formControlName: 'email') names the field
    if (stack === "dart" || stack === "kotlin") {
        let skipUntil = 0;
        const fields = stack === "dart"
            ? /\b(?:((?:Reactive(?!Form\b|FormBuilder|FormArray)|FormBuilder)[A-Z]\w*)|(?:_?[A-Z]\w*)?(?:Field|Input|SearchBar))\s*(?:<\w+\??>\s*)?\(/
            : /\b(?:(?:Date|DateRange|Time)Picker|TimeInput|(?:[A-Z]\w*)?(?:Field|Input))\s*\(/;
        each(fields, (m) => {
            const at = m.index + m[0].length - 1;
            if (at < skipUntil) {
                return;
            }
            // an unclosed call skips the window closeParen already scanned
            const end = closeParen(code, at);
            skipUntil = end === -1 ? at + 4000 : at;
            // only its own arguments count, not those of a widget inside it
            let args = "";
            let depth = 0;
            for (const [part] of code.slice(at, Math.max(at, end)).matchAll(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^"'()]+|[^]/g)) {
                depth -= part === ")" ? 1 : 0;
                args += depth < 2 ? part : "";
                depth += part === "(" ? 1 : 0;
            }
            const field = stack === "kotlin"
                ? /[(,]\s*(state|textFieldState)\s*=\s*([A-Za-z_][\w.]*)\s*[,)]/.exec(args)
                    ?? (/TextField\s*\($/.test(m[0]) && !args.includes("onValueChange") && /^(\()\s*([a-z_][\w.]*)\s*(?:\)|,\s*\w+\s*=(?!=))/.exec(args))
                : m[1]
                    ? /[(,]\s*(?:formControlName|name)\s*:\s*(["'])([^"'$\n]+)\1\s*[,)]/.exec(args)
                    : /[(,]\s*(controller)\s*:\s*([A-Za-z_][\w.]*)!?\s*[,)]/.exec(args);
            if (field) {
                add("field", field[2], m.index);
            }
        });
    }
    // a standalone control has no name, so the bound expression is what must stay
    each(/(?<![\w-])\[(?:formControl|formField|ngModel|\((?:checked|ngModel|value)\))\]\s*=\s*(?:"([^"]+)"|'([^']+)'|([\w$.]+))/, (m) => add("field", (m[1] ?? m[2] ?? m[3]).trim().replace(/\(\)$/, ""), m.index));
    // the name can be cast: register("email" as const)
    each(/\bregister\(\s*["'`]([^"'`]+)["'`](?=\s*(?:as\s+[\w$.]+(?:<[^<>()]*>)?\s*)?[,)])/, (m) => add("field", m[1], m.index));
    // react-hook-form's hooks: useController({ name: "email", control }) and useFieldArray({ control, name: "items" })
    each(/\b(?:useController|useFieldArray)\s*(?:<[^()]{0,200}>\s*)?\(\s*\{(?:[^{}"'`]|\{[^{}]*\}|"[^"\n]*"|'[^'\n]*'){0,400}?(?<![\w$.])name\s*:\s*(["'`])([^"'`\s$]+)\1(?=\s*(?:as\s+[^,}\n]+)?[,}])/, (m) => add("field", m[2], m.index));
    // #1778: Mantine's form.getInputProps("email") and Formik's formik.getFieldProps("password") spread a field the same way,
    // and Formik's object form names it too: getFieldProps({ name: "terms", type: "checkbox" }). The string must be the
    // whole name, so a computed path ("users." + i) records nothing.
    each(/\b(?:getInputProps\s*\(|getFieldProps\s*\(\s*(?:\{\s*name\s*:\s*)?)\s*["'`]([^"'`]+)["'`](?=\s*[,)}])/, (m) => add("field", m[1], m.index));
    if (/\.twig$/i.test(file) || (/\.html?$/i.test(file) && /\{%-?\s*\w/.test(code))) {
        const drawn = String.raw `(?!(?:request|site|page)\.)(?:\w+\.)*?(?:(?:\w*_)?form|\w+Form)\.(?!(?:as_\w+|errors|media|\w+_errors|hidden_tag|csrf_token|\w+_fields|management_form)\b)(\w+)`;
        const draws = String.raw `(?!field_|[\w.]*(?:label|error|help))[\w.]*(?:row|widget|field|input|render)\w*\s*\(\s*`;
        each(new RegExp(String.raw `\{\{-?\s*(?:${draws})?${drawn}(?:\.as_(?:field_group|widget))?\s*(?=[|,()]|-?\}\})`), (m) => {
            if (!/<[^<>]*$/.test(code.slice(Math.max(0, m.index - 400), m.index))) {
                add("field", m[1], m.index);
            }
        });
        each(new RegExp(String.raw `\{%-?\s*(?:\w*field\w*\s+(?:field\s*=\s*)?|include\s+(?!["'][^"'\n]*error)[^%\n]{0,200}?\bfield\s*=\s*)${drawn}(?=\s|-?%\})`), (m) => add("field", m[1], m.index));
    }
    each(/\b(?:get(?:Input|Textarea|Select|Fieldset|Collection)Props\s*\(\s*(?:\w+\.)*?fields\.([A-Za-z_$][\w$.]*)(?=\s*[,)])|name\s*=\s*\{\s*(?:\w+\.)*?fields\.([A-Za-z_$][\w$.]*)\.name\s*\})/, (m) => add("field", m[1] ?? m[2], m.index));
    each(/\{\s*\.\.\.\s*(?:\w+\.)+?fields\.([A-Za-z_$][\w$.]*)\.as\s*\(/, (m) => add("field", m[1], m.index));
    // Laravel wraps its fields in components: <x-text-input name="email" />, <x-forms.select name="size">
    if (/\.blade\.php$/i.test(file)) {
        let unclosed = false;
        let end = -1;
        each(/<(?:x-(?:[\w-]+(?:\.|::))*(?:[\w]+-)*(?:input|select|textarea|checkbox|radio|toggle)|flux:(?:input|select|textarea|checkbox|radio|switch|autocomplete|editor|slider|otp|file-upload|(?:date|datetime|time|color)-picker)(?:\.group)?)(?=[\s/>])/, (m) => {
            if (m.index < end) {
                return;
            }
            const tag = unclosed ? null : routeTagProps(code, m.index + m[0].length, "name");
            unclosed = !tag;
            end = tag?.end ?? end;
            const name = tag && /(?:^|\s)name\s*=\s*(["'])([^"'{}$]+)\1/.exec(tag.top);
            if (name) {
                add("field", name[2], m.index);
            }
        });
    }
    // Rails names a field on its form builder, f.text_field :email, or with a helper, text_field_tag :q
    if (/\.html\.erb$/i.test(file)) {
        const kinds = String.raw `\w+_field|text_area|rich_text_area|check_box|checkbox|radio_button|file_field|(?:grouped_|time_zone_)?(?:collection_)?select|collection_(?:check_boxes|radio_buttons)|input|(?:date|time|datetime)_select`;
        const field = new RegExp(String.raw `(?<![\w.:"'@])(?:@?[a-z_]\w*\.(?:${kinds})|(?:\w+_field|text_area|check_box|radio_button|select)_tag)(?:\s*\(\s*|\s+)(?::([a-z_]\w*)|(["'])([^"'#\n]+)\2)(?=\s*(?:[,)]|$|(?:do|if|unless)\b))`, "g");
        each(/<%(?!#|%)[-=]{0,2}((?:(?!<%)[\s\S])*?)-?%>/, (tag) => {
            // a field named in a comment is not there
            const ruby = tag[1].replace(/(["'])(?:(?!\1)[^\\]|\\[\s\S])*\1?|#[^\n]*/g, (part) => (part[0] === "#" ? " ".repeat(part.length) : part));
            for (const m of ruby.matchAll(field)) {
                add("field", m[1] ?? m[3], tag.index + tag[0].indexOf(tag[1]) + m.index);
            }
        });
    }
    // VeeValidate's hook form of the same field: useField("email") (issue #1803).
    each(/\buseField\s*\(\s*["'`]([^"'`]+)["'`]\s*[,)]/, (m) => add("field", m[1], m.index));
    // phx-hook="Editor" runs the client code of an element
    if (/\.heex$/i.test(file)) {
        each(/(?<![\w:.-])phx-hook\s*=\s*(["'])([\w.]+)\1/, (m) => add("handler", `phx-hook ${m[2]}`, m.index));
    }
    // #1628: Qwik's onClick$, Alpine's x-on:click and Livewire's wire:click, as detect's clickable-div reads them.
    // Livewire's own directives (wire:model, wire:key, wire:loading, ...) are not events.
    const wire = String.raw `wire:(?!(?:model|key|loading|target|navigate|ignore|dirty|offline|transition|stream|replace|confirm|show|text|cloak|current|ref|id)(?![\w-]))[a-z][\w.-]*`;
    // Phoenix sends phx-click="save" to its LiveView
    const handlerNames = String.raw `phx-(?:click|click-away|submit|change|blur|focus|keydown|keyup|window-keydown|window-keyup)(?![\w-])|on[A-Z]\w*\$?|@[a-z][\w.:-]*|v-on:[a-z][\w.-]*|x-on:[a-z][\w.:-]*|${wire}|on:[a-z][\w|]*|\([a-z][\w.]*\)`;
    const declaredType = String.raw `(?:(?<=\b(?:const|let|var)\s+[\w$]+)\s*:\s*(?:[^=;{}]|=>|\{[^{}]*\}){1,300}?(?=\s*=[^=>]))?`;
    const callbackProps = String.raw `(?:v-bind)?:(?:on-[a-z]|on[A-Z]|before-(?:cancel|change|close|enter|hide|leave|open|remove|show|submit|upload)(?![\w-]))[\w:-]*`;
    const webHandlers = /\.vue$/i.test(file) ? `${callbackProps}|${handlerNames}|on[a-z]{4,}` : `${handlerNames}|on[a-z]{4,}`;
    const handlerAttr = new RegExp(String.raw `(?<![\w.:-])(${stack === "web" ? webHandlers : handlerNames})${declaredType}\s*=\s*`);
    const isOpenAssignment = unclosedParens(code);
    if (stack === "js" || stack === "web")
        each(handlerAttr, (m) => {
            const at = m.index + m[0].length;
            if (isOpenAssignment(at)) {
                return;
            }
            const list = m[1].endsWith("$") && /^\{\s*\[\s*/.exec(code.slice(at, at + 200));
            if (list) {
                for (let next = at + list[0].length, item; (item = /^(?:(sync)?\$(?=\()|([A-Za-z_$][\w$.]*)(?=\s*[,\]]))/.exec(code.slice(next, next + 200)));) {
                    const open = next + item[0].length;
                    if (isOpenAssignment(open)) {
                        break;
                    }
                    const name = item[1] ? null : item[2] ?? callee(declaredBody(code, next) ?? "");
                    if (name && !/^(?:undefined|null|false)$/.test(name)) {
                        add("handler", `${m[1]} ${name}`, m.index);
                    }
                    const end = item[2] ? open : closeParen(code, open);
                    next = end + /^\s*,?\s*/.exec(code.slice(end, end + 200))[0].length;
                }
                return;
            }
            const start = pastTemplateSign(code, at);
            const isAssigned = /^on[A-Z]/.test(m[1]) && (/\b(?:const|let|var|private|protected|public|readonly|static|override)\s+$/.test(code.slice(Math.max(0, m.index - 40), m.index)) || (/\s=|=\s/.test(m[0]) && !/["'`{]/.test(code[at])));
            const wrapped = /^\{\s*(?=\$\()/.exec(code.slice(at, at + 40));
            const plain = isAssigned ? assignedHandler(code, at) : declaredBody(code, at + (wrapped ? wrapped[0].length : 0)) ?? valueAfter(code, at);
            const value = start === at ? plain : litValue(code, start);
            const name = value == null ? null : callee(value.trim().replace(FLAG, ""));
            if (name && !/^(?:undefined|null|true|false)$/.test(name))
                add("handler", `${m[1]} ${name}`, m.index);
        });
    // form.addEventListener("submit", save) wires a handler from a script
    if (stack === "js" || stack === "web") {
        each(/\.\s*addEventListener\s*(?:\?\.\s*)?\(\s*(["'`])([\w:.-]+)\1\s*,\s*/, (m) => {
            const start = m.index + m[0].length;
            const end = closeParen(code, m.index + m[0].indexOf("("));
            const expression = code.slice(start, end === -1 ? start + 4000 : end - 1);
            const name = callee(declaredBody(code, start) ?? expression);
            if (name && !/^(?:undefined|null|function|async)$/.test(name)) {
                add("handler", `${m[2]} ${name}`, m.index);
            }
        });
    }
    if (stack === "swift" || stack === "kotlin" || stack === "dart") {
        const handler = (label, start, index) => {
            const flag = stack === "dart" && FLAG.exec(code.slice(start, start + 200));
            const wrapped = stack === "swift" && /^\(\s*(?=\{)/.exec(code.slice(start, start + 200));
            const at = start + (flag || wrapped || [""])[0].length;
            const isBranching = /^(?:if|when|switch)\s*[({]/.test(code.slice(at, at + 40));
            const text = closureBody(code, at) ?? (isBranching ? code.slice(at, at + BRACE_LIMIT) : valueAfter(code, at));
            const value = stack === "swift" ? text?.replace(SWIFT_PARAMS, "") : text;
            // scope.launch { vm.save() } only says where the work runs
            const work = stack === "kotlin" ? value?.replace(KOTLIN_PARAMS, "").replace(/^\s*\w*[sS]cope\s*\.\s*launch\s*(?:\([^()]*\)\s*)?\{\s*(?=[A-Za-z_])/, "") : value;
            const name = work == null ? null : callee(work.replace(/^\(\)\s*(?:=>|\{)?\s*/, ""));
            if (name && !/^(?:true|false|null|nil)$/.test(name))
                add("handler", `${label} ${name}`, index);
        };
        // KeyboardActions(onDone = { save() }) runs on the key of the keyboard, BackHandler { close() } on the back button
        if (stack === "kotlin") {
            let skipUntil = 0;
            each(/(?<![\w$.]|\bfun\s+)(KeyboardActions|(?:Predictive)?BackHandler)\s*(?=[({])/, (m) => {
                const at = m.index + m[0].length;
                if (at < skipUntil) {
                    return;
                }
                const end = code[at] === "(" ? closeParen(code, at) : at;
                skipUntil = end === -1 ? at + 4000 : at;
                const lambda = end === -1 ? null : /^\s*(?=\{)/.exec(code.slice(end, end + 200));
                if (lambda) {
                    handler(m[1], end + lambda[0].length, m.index);
                }
            });
        }
        // uriHandler.openUri("https://...") and Intent(Intent.ACTION_VIEW, Uri.parse("https://..."))
        if (stack === "kotlin") {
            const page = String.raw `(?:\bopenUri\s*\(\s*(?:uri\s*=\s*)?|(?:\bIntent\s*\(\s*(?:Intent\s*\.\s*)?ACTION_VIEW|\blaunchUrl\s*\(\s*[\w@.]+)\s*,\s*(?:(?:android\.net\.)?Uri\s*\.\s*parse\s*\(\s*)?)`;
            each(new RegExp(String.raw `${page}"([^"\s$\\]+)"(?=\s*(?:\.\s*toUri\s*\(\s*\)\s*)?[,)])`), (m) => add("link", m[1], m.index));
            openedByName(each, code, new RegExp(String.raw `${page}(?:(?:\w+\s*\.\s*)?(?:getString|stringResource)\s*\(\s*)?`), add);
        }
        // startActivity(Intent(this, DetailActivity::class.java)) opens a screen; a service or receiver has none
        if (stack === "kotlin") {
            each(/\bIntent\s*\(\s*(?:[A-Za-z_][\w.]*(?:@\w+|\(\s*\))?(?:!!)?)\s*,\s*((?:[A-Za-z_]\w*\.)*[A-Z]\w*)::class\.java\b(?=\s*[,)])/, (m) => {
                if (!/(?:Service|Receiver|Provider)$/.test(m[1])) {
                    add("link", m[1], m.index);
                }
            });
        }
        let parenUnclosed = -1;
        // #1433: Compose fields, switches and dialogs take onValueChange, onCheckedChange and onDismissRequest
        // #1557: Flutter's TextFormField and RefreshIndicator take onFieldSubmitted, onSaved and onRefresh
        // #1555: Compose rows take Modifier.clickable { ... }, and combinedClickable takes onLongClick
        // #1773: Flutter's GestureDetector, TextField, PopupMenuButton, NavigationBar and Dismissible take
        // onDoubleTap, onEditingComplete, onSelected, onDestinationSelected and onDismissed
        const known = "onTapGesture|onLongPressGesture|onPressed|onTap|onDoubleTap|onLongPress|onChanged|onSubmitted|onFieldSubmitted|onEditingComplete|onSaved|onRefresh|onSelected|onDestinationSelected|onDismissed|onReorder|onStepTapped|onStepContinue|onStepCancel|onClick|onLongClick|clickable|onValueChange|onCheckedChange|onDismissRequest|action";
        each(new RegExp(String.raw `\b(${known})\b\s*[:=]?\s*(?=[{A-Za-z_(]|::)`), (m) => {
            let at = m.index + m[0].length;
            // action: String declares a parameter in Kotlin, and let action: Action a property in Swift;
            // val action = intent.action is a plain variable
            const declared = /\b(?:val|var|let)\s+$/.test(code.slice(Math.max(0, m.index - 40), m.index));
            if ((/:\s*$/.test(m[0]) && (stack === "kotlin" || (stack === "swift" && declared))) || (declared && m[1] === "action" && /^(?![\w.]*::)[A-Za-z_(]/.test(code.slice(at, at + 100)))) {
                return;
            }
            const isBlock = code[at] === "{" && !/[:=]/.test(m[0]) && /(?:\b(?:switch|let|var)\s+|\.)$/.test(code.slice(Math.max(0, m.index - 40), m.index));
            const notAction = { dart: /^(?:const\s+)?[A-Z]\w*\(/, swift: /^[A-Z]\w*[?!]?\s*(?:[,)=\n]|$)/ }[stack];
            if (m[1] === "action" && ((stack === "swift" && isBlock) || notAction?.test(code.slice(at, at + 100)))) {
                return;
            }
            // a method declaration after its return type or keyword, void onDismissed(int d) { ... } or
            // fun onClick(v: View) { ... }, is not a callback passed to a widget
            if (code[at] === "(" && !/[:=]/.test(m[0]) && /[\w$>?\]]\s+$/.test(code.slice(Math.max(0, m.index - 40), m.index)))
                return;
            // import androidx.compose.ui.semantics.onClick, or { action in ... }: a name with no value after it
            if (!/[:=]/.test(m[0]) && /[A-Za-z_]/.test(code[at])) {
                return;
            }
            if (m[1] === "clickable" || m[1] === "onLongClick") {
                // #1555: clickable is the Modifier call (Modifier.clickable { ... }), not a plain name like a Boolean parameter
                if (m[1] === "clickable" && !/\.\s*$/.test(code.slice(Math.max(0, m.index - 20), m.index)))
                    return;
                if (code[at] === "(" && !/[:=]/.test(m[0])) {
                    // skip a balanced argument list, nested parens included, to reach the trailing lambda;
                    // the named onClick form is recorded once, as onClick, so clickable leaves it alone
                    if (at < parenUnclosed)
                        return;
                    const end = closeParen(code, at);
                    if (end === -1)
                        parenUnclosed = at + 4000;
                    if (end === -1 || (m[1] === "clickable" && /\bonClick\s*=/.test(code.slice(at, end))))
                        return;
                    at = end;
                    while (at < code.length && /\s/.test(code[at]))
                        at++;
                    if (code[at] !== "{")
                        return;
                }
                else if (m[1] === "clickable" && code[at] !== "{") {
                    return;
                }
            }
            handler(m[1], at, m.index);
        });
        const given = {
            dart: String.raw `\s*:\s*(?=[A-Za-z_(!])(?!\([^()]{0,200}\)\s*\{\s*\})`,
            kotlin: String.raw `\s*=\s*(?=[{A-Za-z_]|::)`,
            swift: String.raw `\s*:\s*(?=\{|[a-z_]\w*(?:\.\w+)*\s*[,)])`,
        }[stack];
        const taskCallback = stack === "swift" && /\bwith(?:TaskCancellationHandler|ObservationTracking)\b/.test(code);
        const roles = String.raw `(?:Primary|Secondary|Tertiary|Surface|Error)(?:Container|Fixed|Variant)*|Background|InverseSurface`;
        each(new RegExp(String.raw `(?<![\w$.])(?!(?:${known}|on(?:${roles}|Conflict|Data|Database|Date|Device|Failure|Generate\w+|Listen|Progress|Queue|Success|Thread|Timeout|UnknownRoute|View))\b)(on[A-Z]\w*${stack === "swift" ? "|primaryAction" : ""})${given}(?![A-Z]\w*\.[A-Z][A-Z\d_]*\b)`), (m) => {
            const before = code.slice(Math.max(0, m.index - 200), m.index);
            const isTrailing = stack === "swift" && code[m.index + m[0].length] === "{" && /\}\s*$/.test(before);
            if (/[(,]\s*$/.test(before) || (isTrailing && !(taskCallback && /^on(?:Cancel|Change)$/.test(m[1])))) {
                handler(m[1], m.index + m[0].length, m.index);
            }
        });
        // #1556: SwiftUI's .onSubmit and .refreshable are modifiers, so the dot
        // is required; a plain `let refreshable = ...` is not a handler
        if (stack === "swift") {
            // Link("Docs", destination: URL(string: "https://...")!), openURL(URL(string: ...)!) and UIApplication's open
            const page = String.raw `\b(?:Link\s*\((?:[^()"]|"[^"\n]*"){0,200}?\bdestination\s*:|openURL\s*\(|(?:UIApplication|NSWorkspace)\s*\.\s*shared\s*\.\s*open\s*\(|SFSafariViewController\s*\(\s*url\s*:)\s*`;
            each(new RegExp(String.raw `${page}URL\s*\(\s*string\s*:\s*"([^"\s\\]+)"\s*\)(?!\s*(?:[!?]\s*)?\.)`), (m) => add("link", m[1], m.index));
            openedByName(each, code, new RegExp(String.raw `${page}(?:URL\s*\(\s*string\s*:\s*)?`), add);
            // .sheet(isPresented: $shown) { SettingsView() }, also inside a NavigationStack, and openWindow(id: "main")
            const open = String.raw `(?:\.\s*(?:sheet|fullScreenCover|popover|navigationDestination)|(?<![\w.])Tab)\s*\((?:[^()"{}]|"[^"\n]*"|\([^()\n]*\)){0,300}(?:\)\s*|,\s*(?:content|destination)\s*:\s*)`;
            const start = String.raw `\{\s*(?:\w+\s+in\s+)?(?:(?:NavigationStack|NavigationView|NavigationSplitView|Group)\s*\{\s*)?`;
            const addScreen = (name, at) => {
                if (!/^(?:[VHZ]Stack|Lazy[VH]\w+|Text|Image|List|Form|ScrollView|GeometryReader|Color|Button|Navigation(?:Stack|View|SplitView|Link)|Group|AnyView|EmptyView)$/.test(name)) {
                    add("link", name, at);
                }
            };
            each(new RegExp(String.raw `${open}${start}([A-Z]\w*)\s*[({]`), (m) => addScreen(m[1], m.index));
            each(new RegExp(String.raw `${open}([A-Z]\w*)\.init\b`), (m) => addScreen(m[1], m.index));
            each(new RegExp(String.raw `${open}(?=\{\s*(?:\w+\s+in\s+)?(?:(?:Group|[VHZ]Stack|Navigation(?:Stack|View))\s*(?:\([^(){}]*\)\s*)?\{\s*)?(?:switch|if)\b)`), (m) => {
                const at = m.index + m[0].length;
                const body = valueAfter(code, at) ?? "";
                let depth = 0;
                let level;
                let from = 0;
                for (const screen of body.matchAll(/\b(?:(?:case\b[^:\n]{0,200}|default\s*):\s*(?:return\s+)?|(?:if\b[^{}]{0,200}|else\s*)\{\s*)(?:Navigation(?:Stack|View)\s*\{\s*)?([A-Z]\w*)\s*[({]/g)) {
                    for (; from < screen.index; from++) {
                        depth += { "{": 1, "}": -1 }[body[from]] ?? 0;
                    }
                    level ??= depth;
                    if (depth === level) {
                        addScreen(screen[1], at + 1 + screen.index);
                    }
                }
            });
            if (/\.\s*tabItem\b/.test(code)) {
                const call = String.raw `\((?:[^()"]|"[^"\n]*"|\([^()]*\)){0,300}\)`;
                const modifiers = String.raw `\s*(?:\.\s*(?!tabItem)\w+\s*(?:${call}|\{[^{}]{0,300}\})\s*){0,8}`;
                each(new RegExp(String.raw `(?<![\w$.])(?:Navigation(?:Stack|View)\s*(?:${call}\s*)?\{\s*)?([A-Z]\w*)\s*${call}${modifiers}(?:\}${modifiers})?\.\s*tabItem\b`), (m) => addScreen(m[1], m.index));
            }
            if (/\bNavigation(?:Stack|Path)\b|\bimport\s+SwiftUI\b/.test(code)) {
                each(/(?<!\w)\w*[pP]ath\s*\.\s*append\s*\(\s*((?:[A-Z]\w*)?\.[a-z]\w*)\s*(?=[(,)])/, (m) => add("link", m[1], m.index));
            }
            const controller = (at) => {
                const found = /^(?:UI(?:Navigation|Hosting)Controller\s*\(\s*root(?:ViewController|View)\s*:\s*)?(?!(?:AV|CN|EK|GK|MF|MP|PH|PK|QL|SF|SK|UI|VN)[A-Z])([A-Z]\w*)\s*\(/.exec(code.slice(at, at + 300));
                return found?.[1];
            };
            const showing = /\b(?:pushViewController\s*\(|(?<!func\s+)(?:present|show|showDetailViewController)\s*\((?=(?:[^()"]|"[^"\n]*"|\((?:[^()"]|"[^"\n]*"|\([^()]*\))*\)){0,300}?,\s*(?:animated|sender)\s*:))\s*/;
            each(showing, (m) => {
                const name = controller(m.index + m[0].length);
                if (name) {
                    add("link", name, m.index);
                }
            });
            openedByName(each, code, showing, add, { kept: /(?<![\w.])([A-Za-z_]\w*)\s*=\s*(?=[A-Z])/, address: controller, constant: /^$/ });
            each(/\b(?:performSegue|instantiateViewController)\s*\(\s*(?:withIdentifier|identifier)\s*:\s*"([^"\\\n]+)"/, (m) => add("link", m[1], m.index));
            each(/(?<![\w$.])openWindow\s*\(\s*id\s*:\s*"([^"\\\n]+)"/, (m) => add("link", m[1], m.index));
            each(/(?<![\w$.])openWindow\s*\((?:\s*id\s*:[^,()]+,)?\s*value\s*:\s*([A-Z]\w*\.[a-z]\w*)/, (m) => add("link", m[1], m.index));
            // .onTapGesture(count: 2, perform: like) names its action, as .onDelete does
            each(/\.\s*(onTapGesture|onLongPressGesture)\s*\((?:(?:[^(){}"[\]]|\([^(){}"]*\)|\[[^[\]{}"]*\]){0,200}?,)?\s*perform\s*:\s*(?=[A-Za-z_{])/, (m) => handler(m[1], m.index + m[0].length, m.index));
            // #1630: UIKit's addTarget(self, action: #selector(logIn), for: ...) and UIBarButtonItem's action:,
            // by method name: #selector(self.logIn) and #selector(resetPassword(_:)) record logIn and resetPassword
            each(/\baction\s*:\s*#selector\s*\(\s*(?:[A-Za-z_]\w*\s*\.\s*)*([A-Za-z_]\w*)/, (m) => add("handler", `action ${m[1]}`, m.index));
            // #1802: TextField, SecureField, TextEditor and .searchable bind their value as text: $email, as
            // v-model does on the web; a text: with no $ binding, or on any other call, is not a field.
            // Names may be Unicode ($café) and keep subscripts ($names[0]); dots stay on one line, so a
            // .padding() modifier on the next line is not part of the name; string literals are not read.
            if (/\b(?:text|value|isOn|selection)\s*:\s*\$/.test(code)) {
                const inString = new Uint8Array(code.length);
                for (const lit of stringLiterals(code, "swift")) {
                    const end = lit.closed ? lit.from + lit.contents.length + (lit.from - lit.start) : lit.from + lit.contents.length;
                    inString.fill(1, lit.start, end);
                }
                const name = String.raw `[\p{L}\p{Nl}_][\p{L}\p{N}\p{M}_]*(?:\[[^\[\]\n]{0,200}\])*`;
                const binding = new RegExp(String.raw `\b(?:text|value|isOn|selection)\s*:\s*\$(${name}(?:[ \t]*\.(?!\s*animation\s*\()[ \t]*${name})*)`, "gu");
                let skipUntil = 0;
                // Toggle(isOn: $on), Picker(selection: $size) and Slider(value: $volume) bind one too
                const controls = String.raw `(?:TextField|SecureField|TextEditor|Toggle|(?:Date|MultiDate|Color|Photos)?Picker|Slider|Stepper)`;
                each(new RegExp(String.raw `\b(?!${controls}\b)[A-Z]\w*\s*\((?:[^(){}"$]|"(?:[^"\\\n]|\\.)*"|\((?:[^()"]|"[^"\n]*"){0,200}\)){0,300}?\b(?:text|isOn)\s*:\s*\$(${name}(?:\.${name})*)`, "u"), (m) => {
                    if (!inString[m.index])
                        add("field", m[1], m.index);
                });
                each(new RegExp(String.raw `(?:\b${controls}|\.\s*searchable)\s*\(`), (m) => {
                    const at = m.index + m[0].length - 1;
                    if (inString[m.index] || at < skipUntil)
                        return;
                    // an unclosed call skips the window closeParen already scanned, so repeats stay linear
                    const end = closeParen(code, at);
                    skipUntil = end === -1 ? at + 4000 : end;
                    // a prompt may hold the same words, so take the first one outside a string
                    const b = [...code.slice(at, skipUntil).matchAll(binding)].find((found) => !inString[at + found.index]);
                    if (b)
                        add("field", b[1].replace(/[ \t]*\.[ \t]*/g, "."), at + b.index);
                });
            }
            let ends;
            // #1777: a List's .onDelete and .onMove (swipe to delete, drag to reorder) take the action
            // as perform: name or a trailing closure, whose parameters (`offsets in`) are skipped
            each(/(?<![\w.])PasteButton\s*\((?:[^(){}]|\([^(){}]*\)){0,200}\)\s*(?=\{)/, (m) => handler("onPaste", m.index + m[0].length, m.index));
            let argsUnclosed = -1;
            each(/\.\s*(onSubmit|refreshable|onDelete|onMove|onEnded|onChanged(?=\s*\()|onDrop|dropDestination|onKeyPress|onOpenURL|onContinueUserActivity|file(?:Im|Ex)porter|accessibility(?:Adjustable)?Action|on(?:[A-Z]\w*)?Command)\b\s*(?=[{(])/, (m) => {
                let at = m.index + m[0].length;
                if (code[at] === "(") {
                    if (at < argsUnclosed)
                        return;
                    const end = closeParen(code, at);
                    if (end === -1) {
                        argsUnclosed = at + 4000;
                        return;
                    }
                    const args = code.slice(at, end);
                    const isModifier = /[)}\]\n]\s*$/.test(code.slice(Math.max(0, m.index - 200), m.index));
                    const trailing = /^\s*(?=\{)/.exec(code.slice(end, end + 200));
                    const named = /[(,]\s*perform\s*:\s*/.exec(args) ?? (isModifier && /[(,]\s*(?=[a-z_][\w.]*\s*\)$)/.exec(args));
                    if (!trailing && !named)
                        return;
                    at = trailing ? end + trailing[0].length : at + named.index + named[0].length;
                }
                if (code[at] !== "{")
                    return handler(m[1], at, m.index);
                ends ??= braceEnds(code);
                const end = ends.get(at);
                const body = end === undefined ? null : code.slice(at + 1, end).replace(SWIFT_PARAMS, "");
                const name = body == null ? null : callee(body);
                if (name && !/^(?:true|false|null|nil)$/.test(name))
                    add("handler", `${m[1]} ${name}`, m.index);
            });
        }
        // #1772: an Android View wires its buttons with setOnClickListener and setOnLongClickListener,
        // a trailing lambda ({ v -> viewModel.logIn() }), a lambda or SAM constructor in the parentheses
        // (({ v -> ... }), (View.OnClickListener { ... })) or a listener argument ((::openSignUp)).
        // Braces are paired once, as for .onSubmit, so unclosed lambdas don't rescan each other. String
        // contents are masked first, as for Flutter's route table, so a listener named in a string is not
        // read and a brace in a string doesn't move a lambda's end.
        if (stack === "kotlin" && /\bset(?:NavigationOnClick|On[A-Z]\w*)Listener/.test(code)) {
            const masked = code.split("");
            for (const lit of stringLiterals(code, "kotlin")) {
                const end = lit.closed ? lit.from + lit.contents.length + (lit.from - lit.start) : lit.from + lit.contents.length;
                for (let k = lit.start; k < end; k++)
                    if (masked[k] !== "\n")
                        masked[k] = " ";
            }
            const text = masked.join("");
            const ends = braceEnds(text);
            const listener = /(?<!\bfun\s+)(?<![\w$])(setNavigationOnClickListener|setOn(?:Click|LongClick|CheckedChange|MenuItemClick|Refresh|EditorAction|ItemClick|ItemLongClick|ItemSelected|ItemReselected|Dismiss|Touch|FocusChange|Key)Listener)\s*(?=[{(]|[A-Za-z_]\w*@\s*\{)/g;
            for (let m; (m = listener.exec(text));) {
                const at = m.index + m[0].length;
                let open = at;
                if (text[open] === "(") {
                    const emptyParen = /^\(\s*\)\s*(?=(?:[A-Za-z_]\w*@\s*)?\{)/.exec(text.slice(open, open + 200));
                    open += emptyParen ? emptyParen[0].length : /^\(\s*/.exec(text.slice(open))[0].length;
                }
                const sam = /^(?:(?:[A-Za-z_]\w*\.)*On[A-Z]\w*Listener\b\s*(?:\(\s*(?=[A-Za-z_:]|\{)|\s*(?=(?:[A-Za-z_]\w*@\s*)?\{))|[A-Z]\w*\s*(?:\(\s*)?(?=(?:[A-Za-z_]\w*@\s*)?\{))/.exec(text.slice(open, open + 200));
                if (sam)
                    open += sam[0].length;
                const label = /^[A-Za-z_]\w*@\s*(?=\{)/.exec(text.slice(open, open + 200));
                if (label)
                    open += label[0].length;
                let value;
                if (text[open] === "{") {
                    const end = ends.get(open);
                    value = end === undefined ? null : text.slice(open + 1, end).replace(KOTLIN_PARAMS, "");
                }
                else {
                    value = /^(?:if|when)\s*[({]/.test(text.slice(open, open + 40)) ? text.slice(open, open + BRACE_LIMIT) : valueAfter(text, open);
                }
                const name = value == null ? null : callee(value);
                if (name && !/^(?:true|false|null|this)$/.test(name))
                    add("handler", `${m[1]} ${name}`, m.index);
            }
        }
    }
    // NavigationLink(destination: OrderView()), NavigationLink("Orders", value: Route.orders) and
    // NavigationLink { OrderView() } label: { ... }; a variable names no screen
    if (stack === "swift") {
        const screen = String.raw `(?!(?:[VHZ]Stack|Lazy[VH]\w+|Text|Image|List|Form|ScrollView|GeometryReader|Color|Button|Navigation\w+|Group|AnyView)\s*[({])((?:[A-Z]\w*\.)*(?:[A-Z]\w*(?=\s*[({])|[A-Z]\w*\.[a-z]\w*(?![\w.]|\s*\.)))`;
        each(new RegExp(String.raw `\bNavigationLink\s*\((?:[^()"{}]|"[^"\n]*"|\([^()\n]*\)){0,200}?\b(?:destination|value)\s*:\s*(?:\{\s*)?${screen}`), (m) => add("link", m[1], m.index));
        each(new RegExp(String.raw `\bNavigationLink\s*(?:\(\s*"[^"\n]*"\s*\)\s*\{\s*${screen}|\{\s*${screen}(?=[\s\S]{0,2000}?\}\s*label\s*:))`), (m) => add("link", m[1] ?? m[2], m.index));
    }
    // #1411: SwiftUI's Button("Save") { ... } and Button { ... } label: pass the action as a trailing closure
    if (stack === "swift") {
        let ends;
        each(/\b(?:Button|Toggle)\s*\((?:[^(){}"]|"(?:[^"\\\n]|\\.)*"|\((?:[^()"]|"[^"\n]*")*\)){0,300}?\bintent\s*:\s*([A-Za-z_][\w.]*)/, (m) => add("handler", `action ${m[1]}`, m.index));
        each(/\bButton\s*(\((?:[^()]|\([^()]*\))*\))?\s*(?=\{)/, (m) => {
            if (m[1] && /\b(?:action|intent)\s*:/.test(m[1])) {
                return;
            }
            ends ??= braceEnds(code);
            const open = m.index + m[0].length;
            const end = ends.get(open);
            if (end === undefined)
                return;
            const name = callee(code.slice(open + 1, end));
            if (name) {
                add("handler", `action ${name}`, m.index);
            }
        });
    }
    // Stimulus runs data-action="click->cart#add"; a Rails helper takes it as data: { action: "cart#add" }
    if (stack === "web") {
        const stimulus = (m) => {
            for (const [action] of m[2].matchAll(/(?<!\S)(?:[\w:.@+-]+->)?[\w-]+#[\w$]+(?::[!\w]+)*(?!\S)/g)) {
                add("handler", `data-action ${action}`, m.index);
            }
        };
        each(/(?<![\w:.-])data-action\s*=\s*(["'])([^"']*)\1/, stimulus);
        if (/\.erb$/i.test(file)) {
            each(/(?<![\w:.-])(?:action:|:action\s*=>|["']data-action["']\s*(?:=>|:))\s*(["'])([^"'\n]*)\1/, stimulus);
        }
    }
    each(/(?<![\w-])(?:data-testid|data-test-id|data-test|data-cy|data-qa|data-e2e|testID|testId)\s*=\s*(?:(["'`])([^"'`]+)\1|\{\s*(["'`])([^"'`]+)\3\s*\})/, (m) => add("testid", m[2] ?? m[4], m.index));
    each(/(?<![\w-])(?:v-bind:|:)(?:data-testid|data-test-id|data-test|data-cy|data-qa|data-e2e|testID|testId)\s*=\s*(?:"\s*'([^'\n]+)'\s*"|'\s*"([^"\n]+)"\s*')/, (m) => add("testid", m[1] ?? m[2], m.index));
    each(/(?<![\w-])\[attr\.(?:data-testid|data-test-id|data-test|data-cy|data-qa|data-e2e)\]\s*=\s*(?:"\s*'([^'\n]+)'\s*"|'\s*"([^"\n]+)"\s*')/, (m) => add("testid", m[1] ?? m[2], m.index));
    each(/\b(?:accessibilityIdentifier|testTag)\s*(?:\(\s*"([^"]+)"|=\s*"([^"]+)")/, (m) => add("testid", m[1] ?? m[2], m.index));
    if (stack === "swift")
        each(/\.accessibility\s*\(\s*identifier\s*:\s*"([^"]+)"/, (m) => add("testid", m[1], m.index));
    each(/\b(?:Key|ValueKey)\(\s*["']([^"']+)["']\s*\)/, (m) => add("testid", m[1], m.index));
    // #1770: in Dart, a typed key, ValueKey<String>('password'), names the same test id; a trailing comma is allowed.
    // A TypeScript generic call with the same name is not a Flutter key.
    if (stack === "dart")
        each(/\b(?:Key|ValueKey)\s*<\s*String\s*>\s*\(\s*["']([^"']+)["']\s*,?\s*\)/, (m) => add("testid", m[1], m.index));
    // button.onclick = save in a script; this.onclick = ... is a class filling its own field
    if (stack === "js" || stack === "web") {
        each(/(?<=[\w$\])]\s*)(?<!\bthis\s*)\.\s*(on(?:click|dblclick|submit|change|input|key(?:down|up|press)|focus|blur|paste|drop))\s*=(?!=)\s*/, (m) => {
            const at = m.index + m[0].length;
            const work = code.slice(at, at + 400).replace(/^((?:async\s+)?function[^()]*\([^()]*\))\s*(?=\{)/, "$1 ");
            const name = callee(declaredBody(code, at) ?? work.slice(0, statementEnd(work)));
            if (name && !/^(?:undefined|null|true|false|function|async)$/.test(name)) {
                add("handler", `${m[1]} ${name}`, m.index);
            }
        });
    }
    // where a form posts is wiring too: <form action="/login">, <button formAction="/save">
    if (stack === "js" || stack === "web") {
        each(/(?<![\w:.-])(?:action|formAction|formaction)\s*=\s*(?:(["'`])([^"'`\s{}#][^"'`\s{}]*)\1|\{\s*(["'`])([^"'`\s{}#][^"'`\s{}]*)\3\s*\})/, (m) => add("link", m[2] ?? m[4], m.index));
        each(/(?<![\w:.-])(?:(?:v-bind:|:)(?:action|formAction|formaction)|\[(?:attr\.)?(?:action|formaction)\])\s*=\s*(?:"\s*'([^'\s{}#][^'\s{}]*)'\s*"|'\s*"([^"\s{}#][^"\s{}]*)"\s*')/, (m) => add("link", m[1] ?? m[2], m.index));
    }
    // <button data-bs-target="#cart"> and <button popovertarget="cart"> open the element with that id
    if (stack === "web" || stack === "js") {
        each(/(?<![\w:.-])(?:data-(?:bs-)?target\s*=\s*(["'])(#[\w:.-]+)\1|(?:popover[tT]arget|command[fF]or)\s*=\s*(?:\{\s*)?(["'])([\w:.-]+)\3)/, (m) => add("link", m[2] ?? `#${m[4]}`, m.index));
    }
    if (stack === "web" || stack === "js") {
        each(/(?<![\w:.-])id\s*=\s*(?:(["'`])([^"'`\s{}$]+)\1|\{\s*(["'`])([^"'`\s{}$]+)\3\s*\})/, (m) => {
            const tag = /<([A-Za-z][\w.:-]*)\s(?:[^<>]|=>)*$/.exec(code.slice(Math.max(0, m.index - 600), m.index))?.[1] ?? "path";
            if (!SVG_DEFINITION.test(tag) && !(SVG_SHAPE.test(tag) && EXPORTED_ID.test(m[2] ?? m[4]))) {
                add("id", m[2] ?? m[4], m.index);
            }
        });
        each(/(?<![\w:.-])(?:(?:v-bind:|:)id|\[(?:attr\.)?id\])\s*=\s*(?:"\s*'([^'\s{}$]+)'\s*"|'\s*"([^"\s{}$]+)"\s*')/, (m) => add("id", m[1] ?? m[2], m.index));
    }
    // #1622: HTML also allows an unquoted value (href=/orders), which runs to whitespace or `>`.
    // Each tag is walked attribute by attribute, stepping over quoted values and framework syntax
    // ((input)="...", [prop]="...", {...props}), so a script's `let href=url;` is never read as one.
    // A value holding a template expression (`{url}`, `/users/{{id}}`, `user${id}`) is skipped
    // whole rather than recorded by its prefix.
    const js = stack === "js" ? jsMarkup(text, !/\.[cm]?ts$/i.test(file)) : null;
    const markup = js?.source ?? code;
    let template = 0;
    for (const [at, url] of [...jsxHrefs].sort((a, b) => a[0] - b[0])) {
        while (js && template < js.templates.length && js.templates[template][1] < at) {
            template++;
        }
        if (js?.templates[template]?.[0] < at) {
            add("link", url, at);
        }
    }
    const readLinkExpression = (from, to, index, isRaw) => {
        linkExpressions.push([from, to]);
        const expression = markup.slice(from, to);
        add("link", objectLinkValue(expression.replace(/^\s*\$?localePath\s*\(([\s\S]*)\)\s*$/, "$1")), index);
        for (const url of pickedDestinations(expression, isRaw)) {
            add("link", url, index);
        }
    };
    const inJsOpaque = (at) => {
        if (!js)
            return false;
        let lo = 0;
        let hi = js.opaque.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (js.opaque[mid][0] <= at)
                lo = mid + 1;
            else
                hi = mid;
        }
        return lo > 0 && at < js.opaque[lo - 1][1];
    };
    // $("#save").on("click", save), $(document).on("click", ".remove", remove) and $("form").submit(send)
    if ((stack === "js" || stack === "web") && /\$|\bjQuery\b/.test(code)) {
        const element = /(?:(?<![\w$.])(?:\$|jQuery)\s*\((?:[^()"'\n]|"[^"\n]*"|'[^'\n]*'|\([^()\n]*\)){0,200}\)|(?<![\w$.])\$[A-Za-z_]\w*)(?=\s*\.)/;
        const event = /\s*\.\s*(?:on\s*\(\s*(["'])([\w:. -]+)\1\s*,\s*(?:(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')\s*,\s*)?(?:\{[^{}]{0,300}\}\s*,\s*)?|(click|dblclick|submit|change|key(?:down|up|press)|focus|blur)\s*\(\s*)(?=[A-Za-z_$(])/y;
        each(element, (m) => {
            for (const from of chainedCalls(code, m.index + m[0].length)) {
                event.lastIndex = from;
                const bound = event.exec(code);
                const at = event.lastIndex;
                const end = closeParen(code, code.indexOf("(", from));
                const name = bound && callee(declaredBody(code, at) ?? code.slice(at, end === -1 ? at + 400 : Math.min(at + 400, end - 1)));
                if (name && !/^(?:undefined|null|true|false|function|async)$/.test(name)) {
                    add("handler", `${bound[2] ?? bound[3]} ${name}`, from);
                }
            }
        });
    }
    // React Native: Linking.openURL("https://...") and Expo's WebBrowser.openBrowserAsync("https://...")
    if (js) {
        each(/(?<![\w$.])(?:Linking\s*\??\.\s*openURL|(?:WebBrowser|AuthSession)\s*\??\.\s*(?:openBrowserAsync|openAuthSessionAsync))\s*\(\s*(["'`])((?:(?!\1)\S)+)\1(?=\s*[,)])/, (m) => {
            if (!inJsOpaque(m.index)) {
                add("link", m[2], m.index);
            }
        });
        openedByName(each, code, /(?<![\w$.])(?:Linking\s*\??\.\s*openURL|(?:WebBrowser|AuthSession)\s*\??\.\s*(?:openBrowserAsync|openAuthSessionAsync))\s*\(\s*/, (kind, value, at) => {
            if (!inJsOpaque(at)) {
                add(kind, value, at);
            }
        });
        // Share.share({ url: "https://..." }) on iOS. A message-only share is not a page,
        // and another object's share is not React Native's.
        each(/(?<![\w$.])Share\s*\??\.\s*share\s*\(\s*\{(?:[^{}]*,)?\s*url\s*:\s*(["'`])((?:(?!\1)\S)+)\1(?!\s*[+.])/, (m) => {
            if (!inJsOpaque(m.index) && !/\$\{/.test(m[2])) {
                add("link", m[2], m.index);
            }
        });
    }
    if (js) {
        each(/(?<![\w$])(?:\$?\w*[Rr]outer|navigation|history)\s*\??\.\s*(?:push|replace|navigate)\s*\(\s*\{/, (m) => {
            if (inJsOpaque(m.index))
                return;
            const from = m.index + m[0].length - 1;
            const end = js.ends.get(from);
            if (end !== undefined)
                readLinkExpression(from, end + 1, m.index);
        });
    }
    else {
        each(/(?<![\w$])(?:\$?\w*[Rr]outer|navigation|history)\s*\??\.\s*(?:push|replace)\s*\(\s*\{\s*(?:path|pathname|name)\s*:\s*["'`]([^"'`\s]+)["'`](?!\s*[+.])/, (m) => {
            linkExpressions.push([m.index, m.index + m[0].length]);
            add("link", m[1], m.index);
        });
    }
    if (stack === "js" || stack === "web") {
        const pairs = [...(js?.ends ?? braceEnds(markup))].sort((a, b) => a[0] - b[0]);
        const isOpenProperty = unclosedParens(markup);
        const around = [];
        let next = 0;
        each(/(?<![\w$.-])(?:(on(?:[A-Z]\w*)?(?:Action|Cancel|Change|Checked|Click|Close|Confirm|Dismiss|Drop|KeyDown|KeyUp|Ok|Press|Select|Submit|Tap|Toggle))|command|handler)\s*(?::\s*|(?=\())/, (m) => {
            for (; next < pairs.length && pairs[next][0] < m.index; next++) {
                while (around.length && around.at(-1)[1] < pairs[next][0]) {
                    around.pop();
                }
                around.push(pairs[next]);
            }
            while (around.length && around.at(-1)[1] < m.index) {
                around.pop();
            }
            const isProperty = /[{,]\s*(?:async\s+)?$/.test(markup.slice(Math.max(0, m.index - 300), m.index));
            if (!isProperty || !around.length || inJsOpaque(m.index) || !isObjectLiteral(markup, ...around.at(-1)) || (!m[1] && !isMenuEntry(markup, m.index))) {
                return;
            }
            const at = m.index + m[0].length;
            if (isOpenProperty(at)) {
                return;
            }
            const value = m[1] && m[0].includes(":") ? assignedHandler(markup, at, ",") : declaredBody(markup, at);
            const name = value && callee(value.replace(FLAG, ""));
            if (name && !/^(?:any|boolean|never|null|string|typeof|undefined|unknown|void)$|(?:^|\.)[A-Z][\w$]*$/.test(name)) {
                add("handler", `${m[1] ?? m[0].match(/^\w+/)[0]} ${name}`, m.index);
            }
        }, markup);
    }
    // React runs a function from <form action={createPost}> and <button formAction={remove}>;
    // on other components an action is often an element
    if (js) {
        each(/(?<![\w:.-])(action|formAction)\s*=\s*(?=\{\s*[A-Za-z_$(])/, (m) => {
            const onForm = m[1] !== "action" || /<[Ff]orm\s[^<]*$/.test(code.slice(Math.max(0, m.index - 2000), m.index));
            if (!onForm || inJsOpaque(m.index)) {
                return;
            }
            const name = callee((valueAfter(code, m.index + m[0].length) ?? "").trim().replace(FLAG, ""));
            if (name && !/^(?:undefined|null)$/.test(name)) {
                add("handler", `${m[1]} ${name}`, m.index);
            }
        });
    }
    if (stack === "web" || stack === "js") {
        // no prototype, so `constructor=x` or `toString=x` is not read as a kind
        const kinds = Object.assign(Object.create(null), { href: "link", action: "link", formaction: "link", id: "id" });
        for (const name of ["data-testid", "data-test-id", "data-test", "data-cy", "data-qa", "data-e2e", "testid"])
            kinds[name] = "testid";
        const fieldTags = new Set(["input", "select", "textarea"]);
        // #1794: htmx request URLs can be unquoted in either spelling.
        for (const verb of ["get", "post", "put", "patch", "delete"]) {
            kinds[`hx-${verb}`] = kinds[`data-hx-${verb}`] = "link";
        }
        const noClose = {};
        let ends = js?.ends;
        const skipBraces = (at) => {
            ends ??= expressionBraceEnds(markup);
            const end = ends.get(at);
            return end === undefined ? -1 : end + 1;
        };
        const tagStart = js ? /<([A-Za-z_$][\w$:.-]*)(?=[\s/>])/g : /<([A-Za-z][\w:.-]*)(?=[\s/>])/g;
        for (let m; (m = tagStart.exec(markup));) {
            if (js && !js.tags.has(m.index))
                continue;
            const tag = m[1].toLowerCase();
            let i = tagStart.lastIndex;
            while (i < markup.length) {
                while (i < markup.length && /[\s/]/.test(markup[i]))
                    i++;
                if (i >= markup.length || markup[i] === ">" || markup[i] === "<")
                    break;
                if (markup[i] === "{") {
                    i = skipBraces(i);
                    if (i < 0)
                        break;
                    continue;
                }
                const nameStart = i;
                while (i < markup.length && !/[\s"'`<>=/{};]/.test(markup[i]))
                    i++;
                // a quote, `=`, `;` or `}` where a name should be: this is not markup
                if (i === nameStart)
                    break;
                const name = markup.slice(nameStart, i).toLowerCase();
                let j = i;
                while (j < markup.length && /\s/.test(markup[j]))
                    j++;
                if (markup[j] !== "=")
                    continue;
                j++;
                while (j < markup.length && /\s/.test(markup[j]))
                    j++;
                if (name === "href" && jsxHrefs.has(nameStart))
                    add("link", jsxHrefs.get(nameStart), nameStart);
                const q = markup[j];
                const boundLink = /^(?:v-bind:|:)(?:href|to)$/.test(name);
                if (q === '"' || q === "'" || q === "`") {
                    const close = j < (noClose[q] ?? Infinity) ? markup.indexOf(q, j + 1) : -1;
                    if (close < 0) {
                        noClose[q] = Math.min(noClose[q] ?? Infinity, j);
                        break;
                    }
                    if (boundLink)
                        readLinkExpression(j + 1, close, nameStart, true);
                    i = close + 1;
                    continue;
                }
                if (q === "{") {
                    i = skipBraces(j);
                    if (i < 0)
                        break;
                    if (name === "href" || name === "to")
                        readLinkExpression(j + 1, i - 1, nameStart);
                    continue;
                }
                const valueStart = j;
                // Only ASCII whitespace or > ends an unquoted HTML value. A nonbreaking space can be part of a URL.
                while (j < markup.length && !/[ \t\n\f\r>]/.test(markup[j]))
                    j++;
                i = j;
                const value = markup.slice(valueStart, j);
                const kind = name === "name" ? (fieldTags.has(tag) ? "field" : null) : kinds[name];
                if (stack !== "web" || !kind || /[{}"'`<]/.test(value) || (kind === "id" && value.includes("$")))
                    continue;
                if ((name === "action" || name === "formaction") && value.startsWith("#"))
                    continue;
                add(kind, value, nameStart);
            }
            // The JS index already distinguishes nested tags from quoted values.
            if (!js && i > tagStart.lastIndex)
                tagStart.lastIndex = i;
        }
    }
    // #1636, #1776: Android IDs and click handlers belong to actual XML start-tag attributes,
    // not references or example text inside another attribute.
    if (stack === "xml") {
        const tags = /<[A-Za-z_:][\w:.-]*(?=[\s/>])/g;
        const attrs = /\s+([^\s"'<>/=]+)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/dy;
        const entities = { amp: "&", apos: "'", gt: ">", lt: "<", quot: '"' };
        const decodeXml = (value) => value.replace(/&(amp|apos|gt|lt|quot);|&#(?:x([0-9a-fA-F]+)|([0-9]+));/g, (entity, name, hex, dec) => {
            if (name)
                return entities[name];
            const point = Number.parseInt(hex ?? dec, hex ? 16 : 10);
            return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
                ? String.fromCodePoint(point) : entity;
        });
        for (let tag; (tag = tags.exec(code));) {
            attrs.lastIndex = tags.lastIndex;
            for (let attr; (attr = attrs.exec(code));) {
                tags.lastIndex = attrs.lastIndex;
                const name = attr[1];
                const raw = attr[2] ?? attr[3];
                const index = attr.indices[1][0];
                if (name === "android:id") {
                    const id = /^@\+?id\/([\w.]+)$/.exec(raw);
                    if (id)
                        add("id", id[1], index);
                }
                else if (name === "android:onClick") {
                    let handler = /^[A-Za-z_]\w*$/.test(raw) ? raw : null;
                    const value = decodeXml(raw);
                    if (value.startsWith("@{") && value.endsWith("}")) {
                        const body = value.slice(2, -1).trim();
                        const ref = /^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*::\s*([A-Za-z_$][\w$]*)$/.exec(body);
                        if (ref)
                            handler = `${ref[1]}::${ref[2]}`;
                        else {
                            const call = /^(?:\([\w$,\s]*\)|[A-Za-z_$][\w$]*)\s*->\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/.exec(body);
                            if (call && closeParen(body, call[0].length - 1) === body.length)
                                handler = call[1];
                        }
                    }
                    if (handler)
                        add("handler", `android:onClick ${handler}`, index);
                }
            }
        }
    }
    // <Route path="..."> and React Navigation's <Stack.Screen name="..."> for any navigator (issue #1632)
    const tagRoutes = (re, prop, kind = "route") => {
        const value = new RegExp(String.raw `(?:^|\s)${prop}\s*=\s*(?:\{?\s*["'\x60]([^"'\x60]*)["'\x60]|\{\s*(${CONSTANT})\s*\})`);
        let unclosed = false;
        let end = -1;
        each(re, (m) => {
            if (unclosed || m.index < end || (js && !js.tags.has(m.index)))
                return;
            const tag = routeTagProps(markup, m.index + m[0].length, prop, js?.ends);
            if (!tag) {
                unclosed = true;
                return;
            }
            end = tag.end;
            const p = value.exec(tag.top);
            if (p && (kind === "route" || !/(?:^|\s)href\s*=/.test(tag.top)))
                add(kind, p[1] ?? p[2], m.index);
        }, markup);
    };
    // TanStack Router: export const Route = createFileRoute("/posts/$postId")({ ... })
    if (stack === "js") {
        each(/(?<![\w$.])(?:createFileRoute|createLazyFileRoute)\s*\(\s*(["'`])([^"'`\s]*)\1(?=\s*[,)])/, (m) => {
            if (!inJsOpaque(m.index)) {
                add("route", m[2], m.index);
            }
        });
    }
    tagRoutes(/<Route\b(?=[\s/>])/, "path");
    tagRoutes(/<(?:[A-Za-z_$][\w$]*\.Screen|NativeTabs\.Trigger)(?=[\s/>])/, "name");
    tagRoutes(/<TabTrigger(?=[\s/>])/, "name", "link");
    // Nested JSX can put earlier spans after later ones, and link spans can overlap.
    // Consume the union in source order so neither case lets a link path through.
    linkExpressions.sort((a, b) => a[0] - b[0]);
    const linkExpressionReader = () => {
        let next = 0;
        let end = -1;
        return (at) => {
            while (next < linkExpressions.length && linkExpressions[next][0] <= at) {
                end = Math.max(end, linkExpressions[next++][1]);
            }
            return at < end;
        };
    };
    const inPathExpression = linkExpressionReader();
    each(/(?<![\w$-])path\s*:\s*["'`]([^"'`]*)["'`](?!\s*[+.])/, (m) => {
        const isUri = stack === "dart" && /\bUri\s*\([^()]{0,200}$/.test(markup.slice(Math.max(0, m.index - 220), m.index));
        if (!isUri && !inPathExpression(m.index) && !inJsOpaque(m.index))
            add("route", m[1], m.index);
    }, markup);
    if (stack === "js" || stack === "web") {
        each(new RegExp(String.raw `(?<![\w$.-])path\s*:\s*(${CONSTANT})(?=\s*,\s*(?:children|[cC]omponent|element|lazy|load\w*|name|redirect\w*|title)\s*[:,}])`), (m) => {
            if (!inJsOpaque(m.index)) {
                add("route", m[1], m.index);
            }
        }, markup);
        each(new RegExp(String.raw `(?<![\w$.-])(?:href|to|routerLink|url|link)\s*:\s*(${CONSTANT})(?=\s*[,}])`), (m) => {
            if (!inJsOpaque(m.index) && isMenuEntry(markup, m.index)) {
                add("link", m[1].replace(/\s*\([\s\S]*$/, ""), m.index);
            }
        }, markup);
        const inDestination = linkExpressionReader();
        each(/(?<![\w$.-])(href|to|routerLink|url|link)\s*:\s*(\[\s*)?(["'`])([^"'`\s]+)\3(?!\s*[+.|])/, (m) => {
            const [, key, list, , url] = m;
            const isRead = /(?<![\w$])(?:navigate|redirect)\s*\(\s*\{\s*$/.test(markup.slice(Math.max(0, m.index - 60), m.index));
            if ((list && key !== "routerLink") || isRead || inDestination(m.index) || inJsOpaque(m.index)) {
                return;
            }
            const isAddress = /^(?:\/|[a-z][a-z+.-]*:)/i.test(url);
            const isMenuLink = (isAddress || url[0] === "#") && !/\.(?:avif|gif|ico|jpe?g|mp4|png|svg|webp|woff2?)$/i.test(url);
            if (key === "href" || key === "routerLink" || (key === "to" ? isAddress : isMenuLink && isMenuEntry(markup, m.index))) {
                add("link", url, m.index);
            }
        }, markup);
    }
    each(/\bcomposable\(\s*(?:route\s*=\s*)?["']([^"']+)["'](?=\s*[,)])/, (m) => add("route", m[1], m.index));
    // a fragment calls findNavController().navigate(R.id.orders), or takes an action of its generated Directions class
    if (stack === "kotlin") {
        each(/\)\s*\??\.\s*navigate\s*\(\s*(R\.id\.\w+)\s*(?=[,)])/, (m) => add("link", m[1], m.index));
        each(/\.\s*navigate\s*\(\s*(?:[a-z]\w*\s*=\s*)?([A-Z]\w*Directions\.[a-z]\w*)\s*\(/, (m) => add("link", m[1], m.index));
    }
    // Navigation 2.8 names a screen by its class: composable<Home> { } and navController.navigate(Home).
    // A navigation graph in XML names it by id: navController.navigate(R.id.home)
    if (stack === "kotlin") {
        each(/\b(?:composable|dialog|bottomSheet|navigation)\s*<\s*([A-Z][\w.]*)\s*>\s*(?=[({])/, (m) => add("route", m[1], m.index));
        each(/\b\w*(?:[nN]av(?:Host)?Controller|[nN]avigator)\s*\??\.\s*(?:navigate(?:SingleTopTo)?|push|replace(?:All)?|goTo)\s*\(\s*(?:route\s*=\s*)?(R\.id\.\w+|[A-Z]\w*(?:\.[A-Z]\w*)*(?:\.[a-z]\w*(?=\s*[,)]))?)\s*(?=[(,)])/, (m) => add("link", m[1], m.index));
        each(/\b\w*[bB]ackStack\s*\.\s*add\s*\(\s*([A-Z]\w*(?:\.[A-Z]\w*)*)\s*(?=[(,)])/, (m) => add("link", m[1], m.index));
        if (/ntryProvider/.test(code)) {
            each(/\bentry\s*<\s*([A-Z][\w.]*)\s*>\s*(?=[({])/, (m) => add("route", m[1], m.index));
        }
        each(/\.\s*navigate\s*\(\s*route\s*=\s*"([^"\s$]+)"\s*(?=[,)])/, (m) => add("link", m[1], m.index));
        each(/\b(?:composable\s*\(\s*(?:route\s*=\s*)?|(?:dialog|bottomSheet|navigation)\s*\((?:\s*startDestination\s*=[^,()]{1,200},)?\s*route\s*=\s*)([A-Z]\w*(?:\.\w+)*)\s*(?=[,)])/, (m) => add("route", m[1], m.index));
        each(/\bnavigation\s*\((?:\s*startDestination\s*=[^,()]{1,200},)?\s*route\s*=\s*"([^"$]+)"/, (m) => add("route", m[1], m.index));
    }
    if (stack === "kotlin")
        each(/\b(?:dialog|bottomSheet)\(\s*(?:route\s*=\s*)?["']([^"']+)["'](?=\s*[,)])/, (m) => add("route", m[1], m.index));
    // #1634: Flutter's named route table, MaterialApp(routes: {'/settings': (context) => ...}).
    // Strings are masked first, so builder text can neither start a table nor move its braces,
    // and each map's own entries are walked once, jumping over nested brackets, so the work
    // stays linear however large the table is. Only the map's own string keys count.
    if (stack === "dart" && /\broutes\s*:|\bGetPage\b/.test(code)) {
        const literalAt = new Map();
        const masked = code.split("");
        for (const lit of stringLiterals(code, "dart")) {
            const end = lit.closed ? lit.from + lit.contents.length + (lit.from - lit.start) : lit.from + lit.contents.length;
            literalAt.set(lit.start, { lit, end });
            for (let k = lit.start; k < end; k++)
                if (masked[k] !== "\n")
                    masked[k] = " ";
        }
        const text = masked.join("");
        const pairs = new Map();
        const opens = [];
        const closer = { "(": ")", "[": "]", "{": "}" };
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (closer[ch])
                opens.push(i);
            else if ((ch === ")" || ch === "]" || ch === "}") && opens.length && closer[text[opens[opens.length - 1]]] === ch)
                pairs.set(opens.pop(), i);
        }
        const table = /\broutes\s*:\s*(?:const\s+)?(?:<[^<>{}]*>\s*)?\{/g;
        for (let m; (m = table.exec(text));) {
            const open = m.index + m[0].length - 1;
            const end = pairs.get(open);
            if (end === undefined)
                continue;
            let entryStart = true;
            for (let i = open + 1; i < end; i++) {
                const found = literalAt.get(i);
                if (found) {
                    let j = found.end;
                    while (j < end && /\s/.test(text[j]))
                        j++;
                    // a raw key (r'/price/$usd') keeps its `$`; an ordinary one interpolates, so it is skipped
                    if (entryStart && found.lit.closed && text[j] === ":" && (dartRawQuote(code, i) || !found.lit.contents.includes("$"))) {
                        add("route", found.lit.contents, i);
                    }
                    entryStart = false;
                    i = found.end - 1;
                }
                else if (pairs.has(i)) {
                    entryStart = false;
                    i = pairs.get(i);
                }
                else if (text[i] === ",") {
                    entryStart = true;
                }
                else if (!/\s/.test(text[i]) && !(text[i] === "r" && literalAt.has(i + 1))) {
                    entryStart = false;
                }
            }
        }
        // #1796: GetX's route list, GetPage(name: '/settings', page: ...). Only the call's own
        // top-level `name:` argument counts, so FormBuilderTextField(name: 'email') saves nothing.
        const getPage = /\bGetPage\s*(?:<[^<>()]*>\s*)?\(/g;
        for (let m; (m = getPage.exec(text));) {
            const open = m.index + m[0].length - 1;
            const end = pairs.get(open);
            if (end === undefined)
                continue;
            for (let i = open + 1; i < end; i++) {
                if (pairs.has(i)) {
                    i = pairs.get(i);
                    continue;
                }
                const arg = text.startsWith("name", i) && /^name\s*:\s*r?/.exec(code.slice(i, i + 400));
                if (!arg || /[\w$]/.test(text[i - 1]))
                    continue;
                const found = literalAt.get(i + arg[0].length);
                if (found && found.lit.closed && (dartRawQuote(code, found.lit.start) || !found.lit.contents.includes("$"))) {
                    add("route", found.lit.contents, i);
                }
            }
        }
    }
    return items;
}
function collect(targets) {
    const cwd = process.cwd();
    const items = [];
    const files = new Set();
    const unreadable = new Set();
    const shown = (file) => path.relative(cwd, file).split(path.sep).join("/") || file;
    for (const target of targets) {
        const root = path.resolve(target);
        let stat;
        try {
            stat = fs.statSync(root);
        }
        catch {
            throw new Error(`Cannot read ${target}`);
        }
        const config = loadConfig(stat.isDirectory() ? root : path.dirname(root));
        const unreadableDirs = [];
        for (const file of walk(root, {}, [], unreadableDirs)) {
            if (ignoredPath(file, config, file))
                continue;
            const rel = shown(file);
            if (files.has(rel))
                continue;
            let text;
            try {
                text = fs.readFileSync(file, "utf8");
            }
            catch {
                unreadable.add(rel);
                continue;
            }
            files.add(rel);
            items.push({ kind: "file", value: rel, file: rel, line: 1 });
            for (const item of extract(text, file))
                items.push({ ...item, file: rel });
        }
        for (const dir of unreadableDirs.filter((d) => !ignoredPath(d, config, d))) {
            unreadable.add(shown(dir));
        }
    }
    // a warning, since a folder nobody can read, such as a database volume, has no wiring to lose
    if (unreadable.size) {
        console.error(`Could not read ${[...unreadable].join(", ")}, so the wiring in there is not covered.`);
    }
    return items;
}
function tally(items) {
    const counts = new Map();
    for (const item of items) {
        const key = `${item.kind}\t${item.value}`;
        if (!counts.has(key))
            counts.set(key, { kind: item.kind, value: item.value, at: [] });
        counts.get(key).at.push(`${item.file}:${item.line}`);
    }
    return counts;
}
function summary(items) {
    return KINDS.map(([kind, plural]) => `${items.filter((i) => i.kind === kind).length} ${plural}`).join(", ");
}
function main(argv) {
    // #1558: Accept --file=path like --file path, keeping any further "=" in the path.
    const args = argv.flatMap((arg) => arg.startsWith("--file=") ? ["--file", arg.slice("--file=".length)] : [arg]);
    if (args.includes("--help") || args.includes("-h")) {
        console.log(usage);
        return 0;
    }
    const check = args.includes("--check");
    const json = args.includes("--json");
    let recordFile = path.join(".unslop-anything", "wiring.json");
    const fileAt = args.indexOf("--file");
    if (fileAt !== -1) {
        if (!args[fileAt + 1] || args[fileAt + 1].startsWith("--")) {
            console.error(`Missing value for --file. Pass the path of the wiring record.\n\n${usage}`);
            return 1;
        }
        recordFile = args[fileAt + 1];
        args.splice(fileAt, 2);
    }
    const unknown = args.find((a) => a.startsWith("-") && !["--check", "--json"].includes(a));
    if (unknown) {
        console.error(`Unknown option ${unknown}\n\n${usage}`);
        return 1;
    }
    const targets = args.filter((a) => !a.startsWith("-"));
    if (!check) {
        let items;
        try {
            items = collect(targets.length ? targets : ["."]);
        }
        catch (e) {
            console.error(e.message);
            return 1;
        }
        if (!items.some((i) => i.kind === "file")) {
            console.error(`No supported source files under ${(targets.length ? targets : ["."]).join(", ")}. Nothing was recorded.`);
            return 1;
        }
        const record = { version: 1, targets: targets.length ? targets : ["."], items };
        try {
            fs.mkdirSync(path.dirname(path.resolve(recordFile)), { recursive: true });
            fs.writeFileSync(recordFile, `${JSON.stringify(record, null, 2)}\n`);
        }
        catch (error) {
            console.error(`Could not write the wiring record at ${recordFile}. ${error.message}`);
            return 1;
        }
        if (json)
            console.log(JSON.stringify({ recorded: items.length, file: recordFile }));
        else
            console.log(`Wiring recorded: ${summary(items)}.\nSaved to ${recordFile}. After the treatment, run it again with --check.`);
        return 0;
    }
    let record;
    try {
        record = JSON.parse(fs.readFileSync(recordFile, "utf8").replace(/^\uFEFF/, ""));
    }
    catch (error) {
        if (error.code === "ENOENT") {
            console.error(`No wiring record at ${recordFile}. Run it without --check before the first edit.`);
        }
        else if (error instanceof SyntaxError) {
            console.error(`${recordFile} is not valid JSON. Fix it or restore it before checking the wiring.`);
        }
        else {
            console.error(`Could not read the wiring record at ${recordFile}. ${error.message}`);
        }
        return 1;
    }
    const validTargets = record?.targets === undefined || (Array.isArray(record.targets) && record.targets.every((t) => typeof t === "string"));
    const validItems = Array.isArray(record?.items) && record.items.every((item) => item && typeof item === "object" && !Array.isArray(item) &&
        typeof item.kind === "string" && typeof item.value === "string" &&
        typeof item.file === "string" && typeof item.line === "number");
    if (!record || typeof record !== "object" || Array.isArray(record) || record.version !== 1 || !validItems || !validTargets) {
        console.error(`${recordFile} is not a wiring record, so nothing was checked. Restore it from git or record again before the first edit.`);
        return 1;
    }
    let items;
    try {
        items = collect(targets.length ? targets : record.targets || ["."]);
    }
    catch (e) {
        console.error(e.message);
        return 1;
    }
    const before = tally(record.items || []);
    const after = tally(items);
    const missing = [];
    for (const [key, entry] of before) {
        const now = after.get(key)?.at.length || 0;
        if (now < entry.at.length)
            missing.push({ kind: entry.kind, value: entry.value, before: entry.at.length, after: now, was: entry.at });
    }
    if (json) {
        console.log(JSON.stringify({ missing }, null, 2));
        return missing.length ? 2 : 0;
    }
    const kept = KINDS.map(([kind, plural]) => {
        const total = (record.items || []).filter((i) => i.kind === kind).length;
        const lost = missing.filter((m) => m.kind === kind).reduce((n, m) => n + m.before - m.after, 0);
        return `${total - lost}/${total} ${plural}`;
    }).join(", ");
    console.log(`Wiring kept: ${kept}.`);
    if (!missing.length)
        return 0;
    console.log("\nMissing:");
    for (const m of missing) {
        const count = m.before > 1 ? ` (${m.before - m.after} of ${m.before})` : "";
        console.log(`  ${m.kind.padEnd(8)} ${m.value}${count}   was at ${m.was.slice(0, 3).join(", ")}${m.was.length > 3 ? ", ..." : ""}`);
    }
    console.log("\nRestore each one, or list it in the report under Ask first with the reason it went.");
    return 2;
}
if (require.main === module)
    process.exitCode = main(process.argv.slice(2));
module.exports = { extract, main };

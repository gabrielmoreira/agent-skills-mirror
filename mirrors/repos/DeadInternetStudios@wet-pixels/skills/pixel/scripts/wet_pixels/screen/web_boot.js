(() => {
    const workletIds = new Map([
        ["godot.audio.worklet.js", "wet-pixels-audio"],
        ["godot.audio.position.worklet.js", "wet-pixels-audio-position"],
    ]);
    const workletUrls = new Map();

    function takePayload(id) {
        const element = document.getElementById(id);
        if (!element) {
            throw new Error(`Missing embedded payload ${id}`);
        }
        const payload = element.textContent;
        element.remove();
        return payload;
    }

    function decodeBase64(source) {
        if (typeof Uint8Array.fromBase64 === "function") {
            return Uint8Array.fromBase64(source);
        }
        const binary = atob(source);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    function decompress(id, start, end) {
        let payload = takePayload(id);
        const length = payload.length;
        let offset = 0;
        const chunkSize = 64 * 1024;
        const compressed = new ReadableStream({
            pull(controller) {
                const next = Math.min(offset + chunkSize, length);
                controller.enqueue(decodeBase64(payload.slice(offset, next)));
                offset = next;
                window.wetPixelsProgress(start + (end - start) * offset / length);
                if (offset === length) {
                    payload = "";
                    controller.close();
                }
            },
        });
        return compressed.pipeThrough(new DecompressionStream("gzip"));
    }

    function locateFile(path) {
        if (!workletIds.has(path)) {
            throw new Error(`Unexpected external Godot asset ${path}`);
        }
        if (!workletUrls.has(path)) {
            const bytes = decodeBase64(takePayload(workletIds.get(path)));
            const script = new Blob([bytes], { type: "text/javascript" });
            workletUrls.set(path, URL.createObjectURL(script));
        }
        return workletUrls.get(path);
    }

    function releaseWorklets() {
        for (const url of workletUrls.values()) {
            URL.revokeObjectURL(url);
        }
        workletUrls.clear();
    }

    async function start() {
        window.wetPixelsProgress(0);
        const missing = Engine.getMissingFeatures({ threads: false });
        if (typeof DecompressionStream !== "function") {
            missing.push("Gzip decompression support. Open this file in a current version of Chrome.");
        }
        if (missing.length) {
            throw new Error(missing.join("\n"));
        }
        const canvas = document.getElementById("canvas");
        if (!canvas) {
            throw new Error("Missing Godot canvas");
        }

        const wasm = new Response(decompress("wet-pixels-wasm", 0, 0.53), {
            headers: { "Content-Type": "application/wasm" },
        });
        const runtime = await new Promise((resolve, reject) => {
            Godot({
                thisProgram: "index",
                locateFile,
                instantiateWasm(imports, receiveInstance) {
                    // Godot's large module must instantiate asynchronously in Chromium.
                    // The factory waits for its success callback, so forward errors separately.
                    const instantiation = typeof WebAssembly.instantiateStreaming === "function"
                        ? WebAssembly.instantiateStreaming(wasm, imports)
                        : wasm.arrayBuffer().then((buffer) => WebAssembly.instantiate(buffer, imports));
                    instantiation
                        .then(({ instance, module }) => receiveInstance(instance, module))
                        .catch(reject);
                    return {};
                },
            }).then(resolve, reject);
        });
        await runtime.initFS([]);
        const pack = await new Response(decompress("wet-pixels-pack", 0.53, 0.95)).arrayBuffer();
        runtime.copyToFS("index.pck", pack);

        if (canvas.tabIndex < 0) {
            canvas.tabIndex = 0;
        }
        const language = navigator.languages?.[0] || navigator.language || "en";
        runtime.initConfig({
            canvas,
            canvasResizePolicy: 0,
            locale: language.split(".")[0].replace("-", "_"),
            focusCanvas: true,
            virtualKeyboard: false,
            godotPoolSize: 4,
            pid: 0,
            onExit: releaseWorklets,
        });
        const status = runtime.callMain(["--main-pack", "index.pck", ...(window.wetPixelsArgs ?? [])]);
        if (status) {
            throw new Error(`Godot exited during startup with status ${status}`);
        }
        window.wetPixelsProgress(1);
        window.wetPixelsReady();
    }

    start().catch((error) => {
        releaseWorklets();
        console.error(error);
        window.wetPixelsError(error instanceof Error ? error.message : String(error));
    });
})();

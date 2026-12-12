#!/usr/bin/env node
import { assert, sourceFor, vm } from "./test-support-2026-11-1.mjs";
await import("./test-2026-11-1.mjs");

function region(module, start, end) {
  const code = sourceFor("telegram-rich-local-media-" + module);
  const a = code.indexOf(start);
  const b = code.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, "Missing " + start);
  return code.slice(a, b);
}

// Exercise the inserted code directly with the pinned build's local bindings.
const roots = ["/allowed"], access = { localRoots: roots }, cfg = {};
const local = "/allowed/a.png", remote = "https://example.invalid/a.png";
const calls = [];
const partition = region("adapter", "const localCandidates =", "return await e.send(e.to,s,{...m,...p,");
const mixed = vm.runInNewContext("(async (e, t, n, s, c, f, m, l) => {" + partition + "})", { process: { env: {} } });
const target = { to: "chat", baseOpts: { cfg }, send: async (...args) => calls.push(args) };
await mixed(target, true, {}, "body", [local, remote], {}, { replyToIdSource: "implicit", replyToMode: "first", replyToMessageId: 7 }, []);
assert.equal(calls.length, 2);
assert.deepEqual([...calls[0][2].richLocalMediaUrls], [local]);
assert.equal(calls[0][2].promptContextProjectionPlan.finalPart, false);
assert.deepEqual([...calls[1][2].mediaUrls], [remote]);
assert.equal(calls[1][2].replyToMessageId, undefined);
assert.equal(calls[1][2].promptContextProjectionPlan.finalPart, true);
await mixed(target, true, { audioAsVoice: true }, "body", [local]);
await mixed(target, false, {}, "body", [local]);
assert.equal(calls.length, 2);

const released = [], accepted = [], observed = [];
const context = {
  resolveOutboundMediaAccessForConfig: (config) => { assert.equal(config, cfg); return access; },
  resolveTelegramRichLocalMedia: async (text, options) => {
    observed.push(options);
    return { text, media: [{}], ids: ["one"], consumedMediaUrls: [local] };
  },
  releaseTelegramRichLocalMedia: (ids) => released.push(...ids),
};
const embed = region("delivery", "let embedded;", "if(c.length===0&&_)");
const reply = vm.runInNewContext(`(async (e, c, u, d) => {
  const s = { text: "body" }, l = { ...s, replyMarkup: {} };
  let a, o, D;
  ${embed} { return null; }
  return { a, o };
})`, context);
const mediaLoader = () => {};
const params = { cfg, mediaLoader, richMessages: true, mediaMaxBytes: 12345, mediaLocalRoots: roots, onMediaAccepted: (urls) => accepted.push(...urls) };
const delivered = await reply(params, [local, remote], async () => 6, async (part) => {
  assert.deepEqual([...part.mediaList], [remote]);
  assert.equal(part.replyMarkup, undefined);
  return { mediaUrls: [remote] };
});
assert.equal(delivered.a, 6);
assert.deepEqual([...delivered.o], [local, remote]);
assert.deepEqual(accepted, [local]);
assert.equal(observed[0].mediaAccess, access);
assert.equal(observed[0].mediaLocalRoots, roots);
assert.equal(observed[0].maxBytes, 12345);
assert.equal(observed[0].mediaLoader, mediaLoader);
assert.equal(await reply({ ...params, guestQueryId: "guest" }, [local]), null);
assert.equal(observed.length, 1);
await assert.rejects(reply(params, [local], async () => { throw new Error("cancelled"); }), /cancelled/);
assert.deepEqual(accepted, [local]);
assert.deepEqual(released, ["one", "one"]);

const send = region("send", "const richLocal = S", "recordActivity();return D");
const direct = vm.runInNewContext(`(async (n, E) => {
  const e = "chat", S = true, t = "body", g = 100;
  ${send}
  return D;
})`, context);
const mediaReadFile = () => {};
const options = { mediaAccess: access, mediaReadFile, mediaLocalRoots: roots, richLocalMediaUrls: [local] };
assert.equal(await direct(options, async () => 7), 7);
assert.equal(observed.at(-1).mediaReadFile, mediaReadFile);
assert.equal(observed.at(-1).mediaAccess, access);
assert.equal(observed.at(-1).mediaLocalRoots, roots);
assert.equal(observed.at(-1).maxBytes, 100);
assert.deepEqual(released, ["one", "one", "one"]);
console.log("PASS: mixed delivery, access, projection, deduplication, guest exclusion and cleanup");

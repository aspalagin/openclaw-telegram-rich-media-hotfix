import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import * as ports from "./ports.mjs";

const targets = [
  {
    file: "text-chunk-limit-CfPVKVBU.mjs", patch: ports.patchLimits,
    modules: ["telegram-rich-media-limit", "telegram-rich-local-media-patterns"],
    stock: "f2599e40ae52ce5cdf3eede21524449865821836efc2825f98f447ea44288a62",
    patched: "f818d73a1d0ae985a2bed2fc9b828f8daab1b71b0fbc0ecbabecfd679427e371",
  },
  {
    file: "send-Eovtow3E.mjs", patch: ports.patchSend,
    modules: ["telegram-rich-local-media-send"],
    stock: "3284d7ded8623ea21a3c67915f9aa1f52e621100d3c085aba3230cd6e9cd3c23",
    patched: "2ee82ed3f45fe3f9ffa1c515e39e6e620de541ca59fb16bcda12851ccd9412b4",
  },
  {
    file: "delivery-EsMQIULg.mjs", patch: ports.patchDelivery,
    modules: ["telegram-rich-local-media-delivery"],
    stock: "9574624def2a29d7c2809c006d62177da9ab73d7482be0a80397af6648da8fac",
    patched: "68245cac5e21777df0716c3f3a808832489955b8765e8bc127cafa86b0ee61d1",
  },
  {
    file: "outbound-adapter-5q-577Jp.mjs", patch: ports.patchAdapter,
    modules: ["telegram-rich-local-media-adapter", "telegram-rich-local-media-prefer-payload"],
    stock: "47201a97939778de68e4503e7a24d0b23ba6bd3232e36e06d4597563cf3cd5dd",
    patched: "c7431b0a1adb1bbfdf998e84e5639472eb8912ea3a4abee968730ed2fbedd8de",
  },
  {
    file: "deliver-prepare-C1DHbMno.mjs", patch: ports.patchHandler,
    modules: ["telegram-rich-local-media-core.1"],
    stock: "d80b0ef66d2fbb4797ac8af8b946dc55f68bf40dc30eb954d1605fed462b8a2b",
    patched: "207704cf1b6ff16da597efdf3c7cdaefc4fe830262d54435f814b604bf24d174",
  },
  {
    file: "deliver-CXurFvHl.mjs", patch: ports.patchCore,
    modules: ["telegram-rich-local-media-core.2"],
    stock: "96ad0e458c32e5ec28d3eb2f686b63644b7069800f3c8a104759fefe0673140e",
    patched: "8aa18e228b96f02ec31ef9acf2d22f0a88e625c634902298b74debe35326b218",
  },
];

const hash = (text) => createHash("sha256").update(text).digest("hex");

export function prepareRich(root, checkOnly, checkSyntax) {
  return targets.map((target) => {
    const file = path.join(root, "dist", target.file);
    const before = fs.readFileSync(file, "utf8");
    const modules = target.modules.map((name) => ({ name }));
    const digest = hash(before);
    if (digest === target.patched) return { file, before, after: before, modules };
    if (digest !== target.stock) throw new Error("Unrecognized bundle: " + target.file);
    if (checkOnly) throw new Error("Hotfix missing from " + target.file);
    const after = target.patch(before);
    if (hash(after) !== target.patched) throw new Error("Unexpected patch result for " + target.file);
    checkSyntax(after, target.file);
    return { file, before, after, modules };
  });
}

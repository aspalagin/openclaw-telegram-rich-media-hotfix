import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { replaceOnce } from "../2026.11.1/helpers.mjs";
import * as ports from "../2026.12.21/ports.mjs";

const targets = [
  {
    file: "text-chunk-limit-1LtQHIeu.mjs", edits: ports.limits,
    modules: ["telegram-rich-media-limit", "telegram-rich-local-media-patterns"],
    stock: "7253c3729e53791a271e777998ec0906a757010df755461d434fc90c36f1b2f5",
  },
  {
    file: "send-Dajg1GdX.mjs", edits: ports.send,
    modules: ["telegram-rich-local-media-send"],
    stock: "f51094e20a0a09a960a8e613da6bbd1b4aec2d57040b05879d7c44aaf8dca373",
  },
  {
    file: "delivery-BcFT0Rv7.mjs", edits: ports.delivery,
    modules: ["telegram-rich-local-media-delivery"],
    stock: "a6cd5087e2d35530c57ca9c28b3a6926328d62ccd1c1c9a12b68845ae7395172",
  },
  {
    file: "outbound-adapter-zFQME0ZN.mjs", edits: ports.adapter,
    modules: ["telegram-rich-local-media-adapter", "telegram-rich-local-media-prefer-payload"],
    stock: "8720d02df49304f73038d7ec260cbc31d228228b2a7aac7d0b9d5a7553d347b9",
  },
  {
    file: "deliver-prepare-CUvVv5Gw.mjs", edits: ports.handler,
    modules: ["telegram-rich-local-media-core.1"],
    stock: "0f7e5b5c502cabf2e5c1120a4e60d81737553a8210414888afa5728b169b9c6c",
  },
  {
    file: "deliver-DC428D5a.mjs", edits: ports.core,
    modules: ["telegram-rich-local-media-core.2"],
    stock: "84e4e030dbb37453c551b39b50a585fee7ac9062eaeb3559120d35c20ac2c54f",
  },
];

const hash = (source) => createHash("sha256").update(source).digest("hex");

export function prepareRich(root, checkOnly, checkSyntax) {
  return targets.map((target) => {
    const file = path.join(root, "dist", target.file);
    const before = fs.readFileSync(file, "utf8");
    const modules = target.modules.map((name) => ({ name }));
    const vanilla = hash(before) === target.stock;
    if (vanilla && checkOnly) throw new Error("Hotfix missing from " + target.file);

    // For an installed bundle, undo every exact edit in memory and require
    // the pinned upstream hash. Replaying must reproduce the input verbatim.
    const reverse = (source) => target.edits.reduceRight(
      (code, [from, to]) => replaceOnce(code, to, from, "installed patch in " + target.file), source);
    const stock = vanilla ? before : reverse(before);
    if (hash(stock) !== target.stock) throw new Error("Unrecognized bundle: " + target.file);
    const after = target.edits.reduce(
      (code, [from, to]) => replaceOnce(code, from, to, "anchor in " + target.file), stock);
    if (vanilla ? reverse(after) !== stock : after !== before) {
      throw new Error("Inconsistent patch in " + target.file);
    }
    if (vanilla) checkSyntax(after, target.file);
    return { file, before, after, modules };
  });
}

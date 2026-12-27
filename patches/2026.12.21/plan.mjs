import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { replaceOnce } from "../2026.11.1/helpers.mjs";
import * as ports from "./ports.mjs";

const targets = [
  {
    file: "text-chunk-limit-BC2l19Rj.mjs", edits: ports.limits,
    modules: ["telegram-rich-media-limit", "telegram-rich-local-media-patterns"],
    stock: "895e98104b42551c9c42e65acf8ba275cafa1ba47e5f9166776a71af1d68df46",
  },
  {
    file: "send-Bkdgt0Kz.mjs", edits: ports.send,
    modules: ["telegram-rich-local-media-send"],
    stock: "15ede24bea3ff006ae6251afa993a2a48875937cfa3879114a0fb20d6e620906",
  },
  {
    file: "delivery-D91sLIrb.mjs", edits: ports.delivery,
    modules: ["telegram-rich-local-media-delivery"],
    stock: "381f70a6955942fd97aeb67b5df82cc4c7b01dc9ca82ba98aca798be935b539d",
  },
  {
    file: "outbound-adapter-DnCJ35WA.mjs", edits: ports.adapter,
    modules: ["telegram-rich-local-media-adapter", "telegram-rich-local-media-prefer-payload"],
    stock: "08f5f3d496b09f41b6f2cc245b99e9186db9983011bddba75d52b3c79c1d1542",
  },
  {
    file: "deliver-prepare-BrwoB2BJ.mjs", edits: ports.handler,
    modules: ["telegram-rich-local-media-core.1"],
    stock: "61de241f438408b6892ea01eeafde876ea4603e6726d69ccf98548b0edf923cf",
  },
  {
    file: "deliver-D0svFYcX.mjs", edits: ports.core,
    modules: ["telegram-rich-local-media-core.2"],
    stock: "16ac9209fc8d03eea21754f0005f7ab7853d91f12a7e2edbd7206dcfca6c72dc",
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

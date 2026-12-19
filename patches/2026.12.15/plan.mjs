import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { replaceOnce } from "../2026.11.1/helpers.mjs";
import * as ports from "./ports.mjs";

const targets = [
  {
    file: "text-chunk-limit-Ce0_XzrL.mjs", edits: ports.limits,
    modules: ["telegram-rich-media-limit", "telegram-rich-local-media-patterns"],
    stock: "7588c664f94e84446b397f77d26f9071ac52be73a471025023490293209c8e5a",
  },
  {
    file: "send-DhHXfM_J.mjs", edits: ports.send,
    modules: ["telegram-rich-local-media-send"],
    stock: "faef678d33009638c56a21c823c566e477575ad4f3c98c63e8314a31f801cd58",
  },
  {
    file: "delivery-D2O5izuC.mjs", edits: ports.delivery,
    modules: ["telegram-rich-local-media-delivery"],
    stock: "e9707772135de192d4caaa40e60696a324b917c2834d73c3c057ed10a19b60da",
  },
  {
    file: "outbound-adapter-Cwd4hUM5.mjs", edits: ports.adapter,
    modules: ["telegram-rich-local-media-adapter", "telegram-rich-local-media-prefer-payload"],
    stock: "270cfa92defd991efd7dab85dd2181f53bbc96b78711a4a3c5ecc6307c0b2b92",
  },
  {
    file: "deliver-prepare-BxL7XBZu.mjs", edits: ports.handler,
    modules: ["telegram-rich-local-media-core.1"],
    stock: "ac85ed94d02e9047b6e4317bb9808b2782a78cbdcdb28fb7c3ab907806be633c",
  },
  {
    file: "deliver-BqO7NCxG.mjs", edits: ports.core,
    modules: ["telegram-rich-local-media-core.2"],
    stock: "d3da2f34af146468e91d01e3f1a11258ec850778d16632457e10d5ac21e0ad5a",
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

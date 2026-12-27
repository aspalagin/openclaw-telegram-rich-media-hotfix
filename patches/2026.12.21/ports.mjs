import { replaceOnce } from "../2026.11.1/helpers.mjs";
import { localMediaHelper } from "../2026.11.1/ports/telegram-rich-local-media-send.mjs";
import { capability, embed, partition, sendRich } from "../2026.12.10/ports.mjs";

// Each pair is a complete, reversible replacement in the pinned npm build.
const insertBefore = (anchor, addition) => [anchor, addition + anchor];

export const limits = [
  ["const TELEGRAM_RICH_MEDIA_LIMIT=50;", "const TELEGRAM_RICH_MEDIA_LIMIT=20;"],
  [String.raw`const MEDIA_SRC_RE=/^https:\/\//i;`,
    String.raw`const MEDIA_SRC_RE=/^(?:https:\/\/|tg:\/\/(?:photo|video|audio|document)\?id=[A-Za-z0-9_-]{1,64}$)/i;`],
];

export const handler = [
  insertBefore("shouldSkipPlainTextSanitization:t?.shouldSkipPlainTextSanitization?",
    `preferPayloadForMedia:t?.preferPayloadForMedia?(payload, overrides)=>t.preferPayloadForMedia({
    payload, cfg:e.cfg, accountId:e.accountId ?? void 0, forceDocument:overrides?.forceDocument ?? e.forceDocument
  }) === true:void 0,`),
];

export const core = [
  ["if(C.sendPayload&&(C.supportsMediaPayload&&v.mediaUrls.length>1||",
    "if(C.sendPayload&&(C.preferPayloadForMedia?.(_,T)===true||C.supportsMediaPayload&&v.mediaUrls.length>1||"],
];

export const adapter = [
  insertBefore("shouldSuppressLocalPayloadPrompt:e.shouldSuppressLocalPayloadPrompt,", capability),
  insertBefore("return await e.send(e.to,s,{...m,...p,",
    replaceOnce(partition, "e.baseOpts.cfg && t", 'e.baseOpts.cfg && t && e.baseOpts.textMode !== "plain"', "payload rich-mode flag")),
];

// As in planTelegramTextDeliveryPages, neither HTML nor plain mode embeds files.
export const delivery = [
  insertBefore("d as createTelegramPreparedSender,", "resolveTelegramRichLocalMedia,releaseTelegramRichLocalMedia,"),
  insertBefore("if(c.length===0&&_)a=await u(l);else if(c.length>0)",
    replaceOnce(embed, "e.richMessages === true", 'p && e.textMode !== "plain"', "reply rich-mode flag")),
];

// The other anchors and bindings match 2026.12.15. sendMessageTelegram gained
// locals in this build, so its minified names differ: D = rich mode,
// T = text mode, x = byte limit, j = chunked sender, M = text result,
// C = whether the implicit reply target is single-use.
const sendText = `
  const richLocal = D && T !== "plain" && n.forceDocument !== true
    ? await resolveTelegramRichLocalMedia(t, {
        maxBytes: x, mediaLocalRoots: n.mediaLocalRoots, mediaReadFile: n.mediaReadFile, mediaAccess: n.mediaAccess,
        extraMediaUrls: n.richLocalMediaUrls, log: (message) => sendLogger.warn(message)
      })
    : { text: t, ids: [], consumedMediaUrls: [] };
  let M;
  try {
    if (!richLocal.text.trim()) throw new Error("Message must be non-empty for Telegram sends");
    M = await j(richLocal.text, "text send");
  } finally {
    releaseTelegramRichLocalMedia(richLocal.ids);
  }
  for (const mediaUrl of Array.isArray(n.richLocalMediaUrls) ? n.richLocalMediaUrls : []) {
    if (!richLocal.consumedMediaUrls.includes(mediaUrl)) await sendMessageTelegram(e, "", {
      ...n, mediaUrls: void 0, mediaUrl, richLocalMediaUrls: void 0, buttons: void 0,
      ...(C ? { replyToMessageId: void 0, quoteText: void 0, quotePosition: void 0, quoteEntities: void 0 } : {})
    });
  }
`;

export const send = [
  ['import{createHash}from"node:crypto";',
    'import{createHash,randomUUID as hotfixTelegramRichMediaRandomUUID}from"node:crypto";'],
  insertBefore("async function sendMessageTelegram(e,t,n){", "\n" + localMediaHelper() + "\n"),
  ["sendRich:async t=>{const n=a.requestParams();const r=n.reply_markup?{reply_markup:n.reply_markup}:{};" +
    "const i=await request(`sendRichMessage`,toTelegramRichMessageContextParams(n),n=>e.api.raw.sendRichMessage({chat_id:e.chatId,rich_message:t,...n,...r}),{rich:true});" +
    "return{...i,acceptedParams:{...i.acceptedParams,...r}}}", sendRich],
  ["const M=await j(t,`text send`);", sendText],
  ["export{getTopicCreatorUserId as A,", "export{resolveTelegramRichLocalMedia,releaseTelegramRichLocalMedia,getTopicCreatorUserId as A,"],
];

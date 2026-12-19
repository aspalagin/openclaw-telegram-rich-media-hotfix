import { replaceOnce } from "../2026.11.1/helpers.mjs";
import { localMediaHelper } from "../2026.11.1/ports/telegram-rich-local-media-send.mjs";

// The npm build shortens local bindings. The plan verifies both file hashes.
export function patchLimits(source) {
  const limited = replaceOnce(source, "const TELEGRAM_RICH_MEDIA_LIMIT=50;", "const TELEGRAM_RICH_MEDIA_LIMIT=20;", "rich block limit");
  return replaceOnce(limited, String.raw`const MEDIA_SRC_RE=/^https:\/\//i;`,
    String.raw`const MEDIA_SRC_RE=/^(?:https:\/\/|tg:\/\/(?:photo|video|audio|document)\?id=[A-Za-z0-9_-]{1,64}$)/i;`, "rich media source");
}

export function patchHandler(source) {
  const anchor = "shouldSkipPlainTextSanitization:t?.shouldSkipPlainTextSanitization?";
  return replaceOnce(source, anchor, `preferPayloadForMedia:t?.preferPayloadForMedia?(payload, overrides)=>t.preferPayloadForMedia({
    payload, cfg:e.cfg, accountId:e.accountId ?? void 0, forceDocument:overrides?.forceDocument ?? e.forceDocument
  }) === true:void 0,` + anchor, "channel payload capability");
}

export function patchCore(source) {
  return replaceOnce(source, "if(C.sendPayload&&(C.supportsMediaPayload&&v.mediaUrls.length>1||",
    "if(C.sendPayload&&(C.preferPayloadForMedia?.(_,T)===true||C.supportsMediaPayload&&v.mediaUrls.length>1||",
    "channel payload selection");
}

// sendRich runs inside the existing prepared sender. Every attempt still
// passes through request(), which controls dispatch and authorization.
export const sendRich = `sendRich: async (richMessage) => {
            const config = e, prepared = a;
            const rawParams = prepared.requestParams();
            const markup = rawParams.reply_markup ? { reply_markup: rawParams.reply_markup } : {};
            const attached = attachTelegramRichLocalMedia(richMessage);
            const sendOnce = (message) => request("sendRichMessage", toTelegramRichMessageContextParams(rawParams),
              (effective) => config.api.raw.sendRichMessage({
                chat_id: config.chatId, rich_message: message, ...effective, ...markup
              }), { rich: true });
            let sent;
            try {
              sent = await sendOnce(attached.richMessage);
            } catch (error) {
              const stripped = attached.ids.length ? stripTelegramRichLocalMediaFromBlocks(richMessage) : null;
              if (!stripped) throw error;
              (config.warn ?? ((message) => sendLogger.warn(message)))("Retrying rich message without attachments: " + formatErrorMessage(error));
              sent = await sendOnce(stripped);
            } finally {
              releaseTelegramRichLocalMedia(attached.ids);
            }
            return { ...sent, acceptedParams: { ...sent.acceptedParams, ...markup } };
          }`;

const sendText = `
  const richLocal = S && n.forceDocument !== true
    ? await resolveTelegramRichLocalMedia(t, {
        maxBytes: g, mediaLocalRoots: n.mediaLocalRoots, mediaReadFile: n.mediaReadFile, mediaAccess: n.mediaAccess,
        extraMediaUrls: n.richLocalMediaUrls, log: (message) => sendLogger.warn(message)
      })
    : { text: t, ids: [], consumedMediaUrls: [] };
  let D;
  try {
    if (!richLocal.text.trim()) throw new Error("Message must be non-empty for Telegram sends");
    D = await E(richLocal.text, "text send");
  } finally {
    releaseTelegramRichLocalMedia(richLocal.ids);
  }
  for (const mediaUrl of Array.isArray(n.richLocalMediaUrls) ? n.richLocalMediaUrls : []) {
    if (!richLocal.consumedMediaUrls.includes(mediaUrl)) await sendMessageTelegram(e, "", {
      ...n, mediaUrls: void 0, mediaUrl, richLocalMediaUrls: void 0, buttons: void 0
    });
  }
`;

export function patchSend(source) {
  let next = replaceOnce(source, 'import{createHash}from"node:crypto";',
    'import{createHash,randomUUID as hotfixTelegramRichMediaRandomUUID}from"node:crypto";', "UUID import");
  const anchor = "async function sendMessageTelegram(e,t,n){";
  next = replaceOnce(next, anchor, "\n" + localMediaHelper() + "\n" + anchor, "local media helper");
  const before = "sendRich:async t=>{const n=a.requestParams();const r=n.reply_markup?{reply_markup:n.reply_markup}:{};" +
    "const i=await request(`sendRichMessage`,toTelegramRichMessageContextParams(n),n=>e.api.raw.sendRichMessage({chat_id:e.chatId,rich_message:t,...n,...r}),{rich:true});" +
    "return{...i,acceptedParams:{...i.acceptedParams,...r}}}";
  next = replaceOnce(next, before, sendRich, "prepared sender");
  next = replaceOnce(next, "const D=await E(t,`text send`);", sendText, "text send");
  return replaceOnce(next, "export{getTopicName as A,", "export{resolveTelegramRichLocalMedia,releaseTelegramRichLocalMedia,getTopicName as A,", "helper exports");
}

// Partition once so only the final part advances prompt context.
export const partition = String.raw`
  const localCandidates = e.baseOpts.cfg && t && e.baseOpts.forceDocument !== true && s.trim()
    && n.audioAsVoice !== true && n.videoAsNote !== true && (process.env.OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA ?? "1").trim() !== "0"
    ? c.filter((url) => /^(?:file:\/\/|\/(?!\/)|~\/)/.test(url.trim())) : [];
  if (localCandidates.length > 0) {
    const remaining = c.filter((url) => !localCandidates.includes(url));
    const project = (finalPart) => f ? { promptContextProjectionPlan: { cursor: f, finalPart } } : {};
    const richResult = await e.send(e.to, s, {
      ...m, ...project(remaining.length === 0), buttons: l, richLocalMediaUrls: localCandidates
    });
    if (remaining.length) await e.send(e.to, "", {
      ...m, ...m.replyToIdSource === "implicit" && (m.replyToMode === "first" || m.replyToMode === "batched")
        ? { replyToMessageId: void 0, quoteText: void 0 } : {},
      ...project(true), mediaUrls: remaining
    });
    return richResult;
  }
`;

export const capability = String.raw`preferPayloadForMedia: ({ payload, cfg, accountId, forceDocument }) => Boolean(cfg)
    && forceDocument !== true && payload?.audioAsVoice !== true && payload?.videoAsNote !== true
    && (process.env.OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA ?? "1").trim() !== "0"
    && typeof payload?.text === "string" && payload.text.trim().length > 0
    && resolveSendableOutboundReplyParts(payload).mediaUrls.some((url) => /^(?:file:\/\/|\/(?!\/)|~\/)/.test(url.trim()))
    && resolveTelegramRichMessages({
      cfg, accountId
    }),`;

export function patchAdapter(source) {
  const anchor = "shouldSuppressLocalPayloadPrompt:e.shouldSuppressLocalPayloadPrompt,";
  const next = replaceOnce(source, anchor, capability + anchor, "Telegram payload capability");
  const send = "return await e.send(e.to,s,{...m,...p,";
  return replaceOnce(next, send, partition + send, "Telegram media partition");
}

// Use the upstream delivery path's configured access, loader, roots and byte limit.
// Keep markup on the first part and report only the attachments actually consumed.
export const embed = `
  let embedded;
  if (e.richMessages === true && !e.guestQueryId && !e.forceDocument && !s.audioAsVoice && !s.videoAsNote && l.text.trim()) {
    const resolved = await resolveTelegramRichLocalMedia(l.text, {
      mediaLoader: e.mediaLoader ?? loadWebMedia, maxBytes: e.mediaMaxBytes,
      mediaLocalRoots: e.mediaLocalRoots, mediaAccess: resolveOutboundMediaAccessForConfig(e.cfg),
      extraMediaUrls: c, log: (message) => e.runtime.log?.(message)
    });
    if (resolved.media.length) embedded = resolved;
  }
  if (embedded) {
    try {
      a = await u({ ...l, text: embedded.text });
    } finally {
      releaseTelegramRichLocalMedia(embedded.ids);
    }
    o = [...embedded.consumedMediaUrls];
    if (o.length) e.onMediaAccepted?.([...o]);
    const remaining = c.filter((url) => !o.includes(url));
    if (remaining.length) {
      const delivery = await d({ ...l, text: "", reply: { ...s, text: "" }, mediaList: remaining, replyMarkup: void 0 });
      a ??= delivery.firstDeliveredMessageId;
      o.push(...delivery.mediaUrls);
      if (delivery.visibleFallbackText !== void 0) D = delivery.visibleFallbackText;
    }
  } else `;

export function patchDelivery(source) {
  const before = "d as createTelegramPreparedSender,";
  const next = replaceOnce(source, before, "resolveTelegramRichLocalMedia,releaseTelegramRichLocalMedia," + before, "helper imports");
  const branch = "if(c.length===0&&_)a=await u(l);else if(c.length>0)";
  return replaceOnce(next, branch, embed + branch, "reply routing");
}

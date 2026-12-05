// MuseRoomWidget.js — ミューズのお部屋ウィジェット for Scriptable (iOS)
// 薬用石鹸が描いた部屋の画像（時間帯別4枚）を GitHub から取得して表示する。
// 画像には散らかりタワー・家具・季節の飾りが焼き込まれていて、
// 状態が変わると薬用石鹸が描き直して差し替える。
// 下部の帯にポイント残高と散らかり具合（state.json）を表示する。
// 取得できないときは前回キャッシュを表示する。

const BASE = "https://raw.githubusercontent.com/unitarocom/muse-room-widget/main/";
const FM = FileManager.local();
const CACHE_IMG = FM.joinPath(FM.documentsDirectory(), "muse-room-cache.jpg");
const CACHE_STATE = FM.joinPath(FM.documentsDirectory(), "muse-room-state.json");

function band() {
  const h = new Date().getHours();
  if (h >= 6 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "day";
  if (h >= 17 && h < 19) return "evening";
  return "night";
}

async function fetchFresh() {
  const v = Math.floor(Date.now() / 1800000); // 30分バケットでキャッシュバスター
  const b = band();
  const img = await new Request(BASE + "room-" + b + ".jpg?v=" + v).loadImage();
  const state = await new Request(BASE + "state.json?v=" + v).loadJSON();
  try {
    FM.writeImage(CACHE_IMG, img);
    FM.writeString(CACHE_STATE, JSON.stringify(state));
  } catch (e) {}
  return { img, state };
}

function loadCache() {
  let img = null, state = null;
  if (FM.fileExists(CACHE_IMG)) img = FM.readImage(CACHE_IMG);
  if (FM.fileExists(CACHE_STATE)) {
    try { state = JSON.parse(FM.readString(CACHE_STATE)); } catch (e) {}
  }
  return { img, state };
}

function drawScene(img, state, size) {
  const ctx = new DrawContext();
  ctx.size = size;
  ctx.opaque = true;
  ctx.respectScreenScale = true;
  if (img) {
    const iw = img.size.width, ih = img.size.height;
    const scale = Math.max(size.width / iw, size.height / ih);
    const w = iw * scale, h = ih * scale;
    // 横は中央寄せ、縦は上寄せ（壁の飾りが切れないように）
    ctx.drawImageInRect(img, new Rect((size.width - w) / 2, 0, w, h));
  } else {
    ctx.setFillColor(new Color("#1c2a4a"));
    ctx.fillRect(new Rect(0, 0, size.width, size.height));
  }
  if (state) {
    const caption = "🪙 " + state.points + " ・ タワー" + state.towers + "本 ・ " + state.phase + "（" + state.clutter + "件）";
    const font = Font.boldSystemFont(11);
    const tw = Math.min(size.width - 24, caption.length * 11 + 20);
    const pill = new Path();
    pill.addRoundedRect(new Rect(8, size.height - 30, tw, 22), 11, 11);
    ctx.addPath(pill);
    ctx.setFillColor(new Color("#000000", 0.55));
    ctx.fillPath();
    ctx.setFont(font);
    ctx.setTextColor(Color.white());
    ctx.setTextAlignedLeft();
    ctx.drawTextInRect(caption, new Rect(16, size.height - 26, tw - 12, 16));
  }
  return ctx.getImage();
}

async function main() {
  let data;
  try {
    data = await fetchFresh();
  } catch (e) {
    data = loadCache();
  }
  const family = config.widgetFamily || "medium";
  const sizes = {
    small: new Size(170, 170),
    medium: new Size(364, 170),
    large: new Size(364, 382),
    extraLarge: new Size(364, 382),
  };
  const size = sizes[family] || sizes.medium;
  const widget = new ListWidget();
  widget.backgroundImage = drawScene(data.img, data.state, size);
  widget.setPadding(0, 0, 0, 0);
  const next = new Date(Date.now() + 30 * 60 * 1000);
  widget.refreshAfterDate = next;
  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }
  Script.complete();
}

await main();

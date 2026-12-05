// MuseRoomWidget.js — ミューズのお部屋ウィジェット for Scriptable (iOS)
// 薬用石鹸が描いた部屋の画像（時間帯別）を GitHub から取得して表示する。
// 大サイズでは部屋全体が収まる専用レイアウト画像を使う。
// 下部の帯にポイント残高・部屋の状態・次の家具までの残り（state.json）を表示。
// タップで Muse アプリを開く。取得できないときは前回キャッシュを表示する。

const BASE = "https://raw.githubusercontent.com/unitarocom/muse-room-widget/main/";
const FM = FileManager.local();

function band() {
  const h = new Date().getHours();
  if (h >= 6 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "day";
  if (h >= 17 && h < 19) return "evening";
  return "night";
}

async function main() {
  const family = config.widgetFamily || "medium";
  const isLarge = family === "large" || family === "extraLarge";
  const file = (isLarge ? "room-large-" : "room-") + band() + ".jpg";
  const cacheImg = FM.joinPath(FM.documentsDirectory(), "mr-" + file);
  const cacheState = FM.joinPath(FM.documentsDirectory(), "mr-state.json");
  const v = Math.floor(Date.now() / 1800000);
  let img = null, state = null;
  try {
    img = await new Request(BASE + file + "?v=" + v).loadImage();
    state = await new Request(BASE + "state.json?v=" + v).loadJSON();
    try { FM.writeImage(cacheImg, img); FM.writeString(cacheState, JSON.stringify(state)); } catch (e) {}
  } catch (e) {
    if (FM.fileExists(cacheImg)) img = FM.readImage(cacheImg);
    if (FM.fileExists(cacheState)) { try { state = JSON.parse(FM.readString(cacheState)); } catch (e2) {} }
  }

  const widget = new ListWidget();
  if (img) widget.backgroundImage = img;
  else widget.backgroundColor = new Color("#141c30");
  widget.setPadding(10, 10, 10, 10);
  widget.url = "hatch://";
  widget.addSpacer();

  if (state) {
    const pill = widget.addStack();
    pill.layoutVertically();
    pill.backgroundColor = new Color("#000000", 0.55);
    pill.cornerRadius = 10;
    pill.setPadding(6, 10, 6, 10);
    const line1 = pill.addText("🪙 " + state.points + " ・ タワー" + state.towers + "本 ・ " + state.phase + "（" + state.clutter + "件）");
    line1.font = Font.boldSystemFont(12);
    line1.textColor = Color.white();
    if (isLarge && state.goalName) {
      const line2 = pill.addText("次の家具「" + state.goalName + "」まで あと" + state.goalLeft);
      line2.font = Font.systemFont(11);
      line2.textColor = new Color("#ffd9a0");
    }
  }

  widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  if (config.runsInWidget) Script.setWidget(widget);
  else if (isLarge) await widget.presentLarge();
  else await widget.presentMedium();
  Script.complete();
}

await main();

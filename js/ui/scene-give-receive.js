import { renderObject } from "./artwork.js";
import { generateProblem } from "../core/problem-gen.js";
import { numberToWords, countWords } from "../core/number-words.js";
import { sanitizeName } from "../core/phrases.js";
import { playCountNote, playReceiveTing } from "../audio/sfx.js";
import { renderAnswerKeypad } from "./keypad.js";

function buildStoryText({ kind, a, b }, chapter, lang, settings = {}) {
  const animal = chapter.animal[lang];
  const obj = chapter.object[lang];
  const cls = chapter.object.classifier;
  const dispName = sanitizeName(lang === "ja" ? settings.nameJa : settings.nameVi, lang);
  const spkName = (lang === "ja" ? settings.speakJa : settings.speakVi)?.trim() || dispName;

  if (lang === "ja") {
    const counter = chapter.object.counter === "hiki" ? "hiki" : "ko";
    const wA = countWords(a, counter, "ja");
    const wB = countWords(b, counter, "ja");
    const fmt = (name) => {
      if (kind === "take") {
        return `${animal}は ${obj}を ${wA} もっています。${name}ちゃんに ${wB} あげました。のこりは いくつ？`;
      }
      if (kind === "missing") {
        return `${obj}が ぜんぶで ${wA} あります。${name}ちゃんに みえているのは ${wB}。かくれているのは いくつ？`;
      }
      if (kind === "compare") {
        return `${animal}は ${wA}。${name}ちゃんは ${wB}。ちがいは いくつ？`;
      }
      return `${animal}は ${obj}を ${wA} もっています。${name}ちゃんが ${animal}に ${wB} あげました。ぜんぶで いくつ？`;
    };
    return { text: fmt(dispName), speak: fmt(spkName) };
  }

  const wA = numberToWords(a, "vi");
  const wB = numberToWords(b, "vi");
  if (kind === "take") {
    return {
      text: `${animal} có ${a} ${cls} ${obj}. ${animal} cho bé ${dispName} ${b} ${cls}. Còn mấy ${cls}?`,
      speak: `${animal} có ${wA} ${cls} ${obj}. ${animal} cho bé ${spkName} ${wB} ${cls}. Còn mấy ${cls}?`
    };
  }
  if (kind === "missing") {
    return {
      text: `${animal} có tất cả ${a} ${cls} ${obj}. Bé ${dispName} thấy ${b} ${cls}. Còn thiếu mấy ${cls}?`,
      speak: `${animal} có tất cả ${wA} ${cls} ${obj}. Bé ${spkName} thấy ${wB} ${cls}. Còn thiếu mấy ${cls}?`
    };
  }
  if (kind === "compare") {
    return {
      text: `${animal} có ${a} ${cls} ${obj}. Bé ${dispName} có ${b} ${cls}. ${animal} nhiều hơn mấy ${cls}?`,
      speak: `${animal} có ${wA} ${cls} ${obj}. Bé ${spkName} có ${wB} ${cls}. ${animal} nhiều hơn mấy ${cls}?`
    };
  }
  return {
    text: `${animal} có ${a} ${cls} ${obj}. Bé ${dispName} cho ${animal} thêm ${b} ${cls}. Tất cả có mấy ${cls}?`,
    speak: `${animal} có ${wA} ${cls} ${obj}. Bé ${spkName} cho ${animal} thêm ${wB} ${cls}. Tất cả có mấy ${cls}?`
  };
}

function buildQuickPrompt(kind, t) {
  const txt = kind === "take" ? t("ui.quickSubPrompt") : t("ui.quickAddPrompt");
  return { text: txt, speak: txt };
}

export function renderGiveReceive(container, { stage, activity, chapter, settings, lang, t, onResult, onSpeakText }) {
  const kind = activity.kind || "add";
  const cap = Math.min(20, activity.max || 10);
  const seed = (Date.now() & 0xffff) + stage * 17 + (activity.minFocus || 0);
  const prob = generateProblem({
    kind,
    max: cap,
    minFocus: activity.minFocus || 0,
    choiceCount: 4,
    seed
  });

  const isQuick = activity.style === "quick" && (kind === "add" || kind === "combine" || kind === "take");
  const storyLine = isQuick ? buildQuickPrompt(kind, t) : buildStoryText(prob, chapter, lang, settings);
  const isTake = kind === "take";
  const opSym = isTake || kind === "compare" || kind === "missing" ? "−" : "+";

  container.innerHTML = `
    <div class="lesson-layout">
      <p class="prompt-text" style="font-size:24px;max-width:820px;">${storyLine.text}</p>
      <div class="big-numeral" style="font-size:52px">${prob.a} ${opSym} ${prob.b} = <span class="answer-slot" id="a4-ans-slot">?</span></div>
      <div id="a4-visual"></div>
      <div id="a4-answer-area"></div>
    </div>
  `;

  const visualHost = container.querySelector("#a4-visual");
  const ansSlot = container.querySelector("#a4-ans-slot");

  if (kind === "add" || kind === "combine") {
    const arena = document.createElement("div");
    arena.className = "math-visual-arena";

    const makeGroupBox = (count, isSecond) => {
      const box = document.createElement("div");
      box.className = "math-group-box" + (isSecond ? " is-add-second" : "");
      const items = document.createElement("div");
      items.className = "math-group-items";
      for (let i = 0; i < Math.min(20, count); i++) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "obj-item";
        item.style.cssText = "width:56px;height:56px;";
        item.innerHTML = renderObject(stage, 44);
        item.addEventListener("click", () => {
          item.classList.add("lit");
          if (isSecond) {
            playCountNote(prob.a + i + 1);
            playReceiveTing();
          } else {
            playCountNote(i + 1);
          }
        });
        items.appendChild(item);
      }
      const badge = document.createElement("div");
      badge.className = "math-group-badge";
      badge.textContent = isSecond ? `+${count}` : String(count);
      box.append(items, badge);
      return box;
    };

    const opBadge = document.createElement("div");
    opBadge.className = "math-op-badge op-add";
    opBadge.textContent = "+";

    arena.append(makeGroupBox(prob.a, false), opBadge, makeGroupBox(prob.b, true));
    visualHost.appendChild(arena);
  } else if (kind === "take") {
    const arena = document.createElement("div");
    arena.className = "math-visual-arena";

    const remBox = document.createElement("div");
    remBox.className = "math-group-box";
    const remItems = document.createElement("div");
    remItems.className = "math-group-items";
    if (prob.answer === 0) {
      const zeroEl = document.createElement("span");
      zeroEl.style.cssText = "font-size:32px;font-weight:900;color:var(--accent);padding:8px 16px;";
      zeroEl.textContent = "0";
      remItems.appendChild(zeroEl);
    } else {
      for (let i = 0; i < Math.min(20, prob.answer); i++) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "obj-item";
        item.style.cssText = "width:56px;height:56px;";
        item.innerHTML = renderObject(stage, 44);
        item.addEventListener("click", () => {
          item.classList.add("lit");
          playCountNote(i + 1);
        });
        remItems.appendChild(item);
      }
    }
    const remBadge = document.createElement("div");
    remBadge.className = "math-group-badge";
    remBadge.textContent = "?";
    remBox.append(remItems, remBadge);

    const opBadge = document.createElement("div");
    opBadge.className = "math-op-badge op-sub";
    opBadge.textContent = "−";

    const cutBox = document.createElement("div");
    cutBox.className = "math-group-box sub-removed-zone";
    const cutItems = document.createElement("div");
    cutItems.className = "math-group-items";
    for (let i = 0; i < Math.min(20, prob.b); i++) {
      const item = document.createElement("div");
      item.className = "obj-item is-crossed";
      item.style.cssText = "width:56px;height:56px;";
      item.innerHTML = renderObject(stage, 44);
      cutItems.appendChild(item);
    }
    const cutBadge = document.createElement("div");
    cutBadge.className = "math-group-badge";
    cutBadge.textContent = `−${prob.b}`;
    cutBox.append(cutItems, cutBadge);

    arena.append(remBox, opBadge, cutBox);
    visualHost.appendChild(arena);
  } else if (kind === "compare") {
    const tray = document.createElement("div");
    tray.className = "objects-tray";
    tray.style.cssText = "flex-direction:column;align-items:flex-start;gap:10px;min-height:110px;";
    const makeRow = (count, isTop) => {
      const rowEl = document.createElement("div");
      rowEl.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;";
      for (let i = 0; i < Math.min(20, count); i++) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "obj-item";
        item.style.cssText = "width:52px;height:52px;";
        if (isTop && i >= prob.b) {
          item.style.borderColor = "var(--total)";
          item.style.background = "var(--amber-bg)";
        }
        item.innerHTML = renderObject(stage, 40);
        item.addEventListener("click", () => {
          item.classList.add("lit");
          playCountNote(i + 1);
        });
        rowEl.appendChild(item);
      }
      return rowEl;
    };
    tray.append(makeRow(prob.a, true), makeRow(prob.b, false));
    visualHost.appendChild(tray);
  } else if (kind === "missing") {
    const tray = document.createElement("div");
    tray.className = "objects-tray";
    tray.style.minHeight = "100px";
    for (let i = 0; i < Math.min(20, prob.a); i++) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "obj-item";
      item.style.cssText = "width:56px;height:56px;";
      if (i < prob.b) {
        item.innerHTML = renderObject(stage, 44);
        item.addEventListener("click", () => {
          item.classList.add("lit");
          playCountNote(i + 1);
        });
      } else {
        item.style.border = "3px dashed var(--accent)";
        item.style.background = "#F4F0FF";
        item.style.cursor = "default";
        item.innerHTML = `<span style="font-size:26px;font-weight:900;color:var(--accent)">?</span>`;
      }
      tray.appendChild(item);
    }
    visualHost.appendChild(tray);
  }

  const answerArea = container.querySelector("#a4-answer-area");
  const ansWord = numberToWords(Math.min(100, prob.answer), lang);
  const ansSpeech = lang === "ja"
    ? `${countWords(Math.min(100, prob.answer), chapter.object.counter, "ja")} ${chapter.object.ja} ですね！`
    : `${countWords(Math.min(100, prob.answer), chapter.object.classifier, "vi")} ${chapter.object.vi} đó!`;

  if (activity.inputMode === "keypad") {
    const keypad = renderAnswerKeypad(answerArea, {
      maxVal: Math.max(10, cap),
      t,
      onChange: (str) => {
        ansSlot.textContent = str || "?";
        ansSlot.classList.toggle("has-value", Boolean(str));
      },
      onSubmit: (val, submitBtn) => {
        if (val === prob.answer) {
          submitBtn.classList.add("is-correct");
          keypad.setDisabled(true);
          ansSlot.textContent = String(prob.answer);
          ansSlot.classList.add("has-value");
          onResult(true, submitBtn, ansWord, null, ansSpeech);
        } else {
          submitBtn.classList.add("is-wrong");
          onResult(false, submitBtn, ansWord, () => {
            keypad.reset();
            ansSlot.textContent = "?";
            ansSlot.classList.remove("has-value");
          });
        }
      }
    });
  } else {
    const row = document.createElement("div");
    row.className = "choices-row";
    prob.choices.forEach((val) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-card";
      btn.textContent = String(val);
      btn.addEventListener("click", () => {
        if (val === prob.answer) {
          btn.classList.add("is-correct");
          ansSlot.textContent = String(prob.answer);
          ansSlot.classList.add("has-value");
          onResult(true, btn, ansWord, null, ansSpeech);
        } else {
          btn.classList.add("is-wrong");
          onResult(false, btn, ansWord, () => btn.classList.remove("is-wrong"));
        }
      });
      row.appendChild(btn);
    });
    answerArea.appendChild(row);
  }

  if (onSpeakText) onSpeakText(storyLine.speak);
}

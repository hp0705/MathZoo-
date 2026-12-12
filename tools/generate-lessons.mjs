import fs from "node:fs";
import path from "node:path";

const STAGE_COUNTS = [6, 10, 10, 10, 10, 10, 10, 9, 10];
const STAGE_LIMITS = { 1: 5, 2: 10, 3: 5, 4: 7, 5: 10, 6: 100, 7: 10, 8: 100, 9: 20 };

const STAGE_TITLES = {
  1: { vi: "Đếm 1 đến 5", ja: "1から5まで かぞえよう" },
  2: { vi: "Số đến 10", ja: "10までの すうじ" },
  3: { vi: "Cộng trừ trong 5", ja: "5までの たしざん・ひきざん" },
  4: { vi: "Cộng trừ trong 7", ja: "7までの たしざん・ひきざん" },
  5: { vi: "Cộng trừ trong 10 & dấu", ja: "10までの けいさんと しるし" },
  6: { vi: "Đếm 20–100 & so sánh", ja: "20・100までと くらべる" },
  7: { vi: "Thành thạo trong 10", ja: "10までの ぶんしょうだい" },
  8: { vi: "Mở rộng tròn chục & qua 10", ja: "おおきい すうじの けいさん" },
  9: { vi: "Quảng trường Lễ hội", ja: "おまつりひろばの おたのしみ" }
};

function makeLessonTitle(stage, order) {
  if (stage === 3) {
    if (order <= 4) return { vi: `Phép cộng trong 5 (${order})`, ja: `5までの たしざん (${order})` };
    if (order <= 8) return { vi: `Phép trừ trong 5 (${order - 4})`, ja: `5までの ひきざん (${order - 4})` };
    return { vi: `Ôn cộng trừ trong 5 (${order - 8})`, ja: `5までの たしざん・ひきざん (${order - 8})` };
  }
  if (stage === 4) {
    if (order <= 4) return { vi: `Phép cộng trong 7 (${order})`, ja: `7までの たしざん (${order})` };
    if (order <= 8) return { vi: `Phép trừ trong 7 (${order - 4})`, ja: `7までの ひきざん (${order - 4})` };
    return { vi: `Ôn cộng trừ trong 7 (${order - 8})`, ja: `7までの たしざん・ひきざん (${order - 8})` };
  }
  if (stage === 5) {
    if (order <= 3) return { vi: `Phép cộng trong 10 (${order})`, ja: `10までの たしざん (${order})` };
    if (order <= 6) return { vi: `Phép trừ trong 10 (${order - 3})`, ja: `10までの ひきざん (${order - 3})` };
    if (order === 7) return { vi: "Ôn cộng trừ trong 10", ja: "10までの たしざん・ひきざん" };
    if (order === 8) return { vi: "Làm quen dấu lớn hơn (>)", ja: "おおきいの しるし (>)" };
    if (order === 9) return { vi: "Làm quen dấu bé hơn (<) & =", ja: "ちいさいの しるし (<) と =" };
    return { vi: "Trộn ba dấu > < =", ja: "3つの しるし > < =" };
  }
  if (stage === 6) {
    if (order <= 4) return { vi: `Đếm đến 20 & dấu (${order})`, ja: `20までの すうじと しるし (${order})` };
    if (order <= 8) return { vi: `Đếm đến 100 (${order - 4})`, ja: `100までの すうじ (${order - 4})` };
    if (order === 9) return { vi: "Ôn dấu trong phạm vi 20", ja: "20までの しるし ふくしゅう" };
    return { vi: "So sánh số hai chữ số", ja: "おおきい かずを くらべよう" };
  }
  return {
    vi: `${STAGE_TITLES[stage].vi} (${order})`,
    ja: `${STAGE_TITLES[stage].ja} (${order})`
  };
}

function makeActivities(stage, order) {
  if (stage === 1) {
    const cap = Math.min(5, order <= 2 ? 3 : 5);
    return [
      { type: "A1", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A2", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A7", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A3", max: cap, showSymbols: false, voiceIds: ["story-cmp-01"] },
      { type: "A8", digit: Math.min(5, order), max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A2", max: cap, showSymbols: false, review: true, count: 2, voiceIds: ["story-count-01"] }
    ];
  }

  if (stage === 2) {
    if (order === 10) {
      return [
        { type: "A11", kind: "ordinal", max: 10, showSymbols: false, voiceIds: ["story-count-01"] },
        { type: "A1", max: 10, showSymbols: false, voiceIds: ["story-count-01"] },
        { type: "A11", kind: "ordinal", max: 10, showSymbols: false, voiceIds: ["story-count-01"] },
        { type: "A2", max: 10, showSymbols: false, voiceIds: ["story-count-01"] },
        { type: "A7", max: 10, showSymbols: false, voiceIds: ["story-count-01"] },
        { type: "A11", kind: "ordinal", max: 10, showSymbols: false, review: true, count: 2, voiceIds: ["story-count-01"] }
      ];
    }
    const cap = order <= 4 ? 7 : 10;
    return [
      { type: "A1", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A2", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A7", max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A3", max: cap, showSymbols: false, voiceIds: ["story-cmp-01"] },
      { type: "A8", digit: order % 10, max: cap, showSymbols: false, voiceIds: ["story-count-01"] },
      { type: "A2", max: cap, showSymbols: false, review: true, count: 2, voiceIds: ["story-count-01"] }
    ];
  }

  if (stage === 3) {
    if (order <= 4) {
      return [
        order === 1
          ? { type: "A3", max: 5, showSymbols: true, voiceIds: ["story-cmp-01"] }
          : { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "story", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A17", kind: "add", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "story", inputMode: order % 2 === 0 ? "keypad" : "choice", max: 5, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      ];
    }
    if (order <= 8) {
      return [
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A17", kind: "take", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: order % 2 === 0 ? "keypad" : "choice", max: 5, showSymbols: true, review: true, count: 2, voiceIds: ["story-take-01"] }
      ];
    }
    return [
      { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A18", kind: "mixed", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A17", kind: "mixed", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "story", inputMode: "choice", max: 5, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 5, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A18", kind: "mixed", max: 5, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
    ];
  }

  if (stage === 4) {
    if (order <= 4) {
      return [
        order === 1
          ? { type: "A3", max: 7, showSymbols: true, voiceIds: ["story-cmp-01"] }
          : { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "story", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A17", kind: "add", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "story", inputMode: order % 2 === 0 ? "keypad" : "choice", max: 7, minFocus: 6, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      ];
    }
    if (order <= 8) {
      return [
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A17", kind: "take", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: order % 2 === 0 ? "keypad" : "choice", max: 7, minFocus: 6, showSymbols: true, review: true, count: 2, voiceIds: ["story-take-01"] }
      ];
    }
    return [
      { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A18", kind: "mixed", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A17", kind: "mixed", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A4", kind: "take", style: "story", inputMode: "keypad", max: 7, minFocus: 6, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A18", kind: "mixed", max: 7, minFocus: 6, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
    ];
  }

  if (stage === 5) {
    if (order <= 3) {
      return [
        { type: "A6", max: 10, showSymbols: true, voiceIds: ["story-ten-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "story", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A17", kind: "add", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "add", style: "story", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      ];
    }
    if (order <= 6) {
      return [
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A17", kind: "take", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "take", style: "story", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, review: true, count: 2, voiceIds: ["story-take-01"] }
      ];
    }
    if (order === 7) {
      return [
        { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A18", kind: "mixed", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A17", kind: "mixed", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A4", kind: "add", style: "story", inputMode: "choice", max: 10, minFocus: 8, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A18", kind: "mixed", max: 10, minFocus: 8, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      ];
    }
    if (order === 8) {
      return [
        { type: "A10", variant: "a", max: 10, allowEqual: false, focusSign: ">", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A10", variant: "b", max: 10, allowEqual: false, focusSign: ">", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A6", max: 10, showSymbols: true, voiceIds: ["story-ten-01"] },
        { type: "A10", variant: "a", max: 10, allowEqual: false, focusSign: ">", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A10", variant: "b", max: 10, allowEqual: false, focusSign: ">", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      ];
    }
    if (order === 9) {
      return [
        { type: "A10", variant: "a", max: 10, allowEqual: true, focusSign: "<", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A10", variant: "b", max: 10, allowEqual: true, focusSign: "<", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A3", max: 10, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A10", variant: "b", max: 10, allowEqual: true, focusSign: "<", eyes: true, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-take-01"] },
        { type: "A10", variant: "b", max: 10, allowEqual: true, focusSign: "<", eyes: true, showSymbols: true, review: true, count: 2, voiceIds: ["story-cmp-01"] }
      ];
    }
    return [
      { type: "A10", variant: "a", max: 10, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
      { type: "A10", variant: "b", max: 10, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
      { type: "A18", kind: "mixed", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A10", variant: "b", max: 10, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
      { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A10", variant: "b", max: 10, allowEqual: true, eyes: false, showSymbols: true, review: true, count: 2, voiceIds: ["story-cmp-01"] }
    ];
  }

  if (stage === 6) {
    if (order <= 4) {
      const isThird = order % 3 === 0;
      return [
        { type: "A1", max: 20, showSymbols: true, voiceIds: ["story-count-01"] },
        { type: "A6", max: 20, showSymbols: true, voiceIds: ["story-ten-01"] },
        { type: "A2", max: 20, showSymbols: true, voiceIds: ["story-count-01"] },
        { type: "A7", max: 20, showSymbols: true, voiceIds: ["story-count-01"] },
        { type: "A4", kind: order % 2 === 0 ? "take" : "add", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: [order % 2 === 0 ? "story-take-01" : "story-add-01"] },
        isThird || order === 4
          ? { type: "A10", variant: "b", max: 20, allowEqual: true, eyes: false, showSymbols: true, review: true, count: 2, voiceIds: ["story-cmp-01"] }
          : { type: "A2", max: 20, showSymbols: true, review: true, count: 2, voiceIds: ["story-count-01"] }
      ];
    }
    const isThird = order % 3 === 0;
    const reviewAct = isThird
      ? { type: "A10", variant: "b", max: 20, allowEqual: true, eyes: false, showSymbols: true, review: true, count: 2, voiceIds: ["story-cmp-01"] }
      : { type: "A9", max: 100, showSymbols: true, review: true, count: 2, voiceIds: ["story-board-01"] };

    if (order === 9 || order === 10) {
      return [
        { type: "A10", variant: "b", max: order === 9 ? 20 : 100, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A9", max: 100, showSymbols: true, voiceIds: ["story-board-01"] },
        { type: "A11", kind: "ordinal", max: 10, showSymbols: true, voiceIds: ["story-count-01"] },
        { type: "A10", variant: "b", max: order === 9 ? 20 : 100, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A2", max: 100, showSymbols: true, voiceIds: ["story-count-01"] },
        reviewAct
      ];
    }
    return [
      { type: "A9", max: 100, showSymbols: true, voiceIds: ["story-board-01"] },
      { type: "A2", max: 100, showSymbols: true, voiceIds: ["story-count-01"] },
      { type: "A9", max: 100, showSymbols: true, voiceIds: ["story-board-01"] },
      { type: "A11", kind: "ordinal", max: 10, showSymbols: true, voiceIds: ["story-count-01"] },
      { type: "A2", max: 100, showSymbols: true, voiceIds: ["story-count-01"] },
      reviewAct
    ];
  }

  if (stage === 7) {
    const isThird = order % 3 === 0;
    const reviewAct = isThird
      ? { type: "A10", variant: "c", max: 10, allowEqual: true, eyes: false, showSymbols: true, review: true, count: 2, voiceIds: ["story-cmp-01"] }
      : { type: "A4", kind: "add", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] };

    if (order === 9) {
      return [
        { type: "A10", variant: "c", max: 10, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A4", kind: "combine", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
        { type: "A10", variant: "c", max: 10, allowEqual: true, eyes: false, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A4", kind: "compare", inputMode: "choice", max: 10, showSymbols: true, voiceIds: ["story-cmp-01"] },
        { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-take-01"] },
        reviewAct
      ];
    }
    const kinds = ["add", "combine", "take", "compare"];
    const k = kinds[(order - 1) % kinds.length];
    const lastAct = order === 8
      ? { type: "A16", topic: "bond", inputMode: "choice", max: 5, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
      : order === 10
        ? { type: "A16", topic: "bond", inputMode: "keypad", max: 5, showSymbols: true, review: true, count: 2, voiceIds: ["story-add-01"] }
        : reviewAct;
    return [
      { type: "A4", kind: k, inputMode: "choice", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A4", kind: "combine", style: "quick", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A17", kind: "mixed", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A18", kind: "mixed", max: 10, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", style: "story", inputMode: "choice", max: 10, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A4", kind: "compare", inputMode: "keypad", max: 10, showSymbols: true, voiceIds: ["story-cmp-01"] },
      lastAct
    ];
  }

  if (stage === 8) {
    const cap = order <= 4 ? 100 : 20;
    return [
      { type: "A4", kind: "add", inputMode: "choice", max: cap, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", inputMode: "keypad", max: cap, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A9", max: cap, showSymbols: true, voiceIds: ["story-board-01"] },
      { type: "A4", kind: "combine", inputMode: "keypad", max: cap, showSymbols: true, voiceIds: ["story-add-01"] },
      { type: "A4", kind: "take", inputMode: "choice", max: cap, showSymbols: true, voiceIds: ["story-take-01"] },
      { type: "A2", max: cap, showSymbols: true, review: true, count: 2, voiceIds: ["story-count-01"] }
    ];
  }

  // Stage 9: Festival Plaza (optional)
  if (order === 9) {
    return [
      { type: "A15", topic: "neighbor", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A15", topic: "neighbor", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A15", topic: "neighbor", max: 20, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A15", topic: "neighbor", max: 20, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A16", topic: "bond", max: 5, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A16", topic: "bond", max: 5, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A16", topic: "bond", max: 5, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A16", topic: "bond", max: 5, showSymbols: false, review: true, voiceIds: ["story-plaza-01"] }
    ];
  }
  if (order === 10) {
    return [
      { type: "A14", topic: "clockHalf", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A14", topic: "clockHalf", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A13", topic: "position", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A12", topic: "pattern", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A14", topic: "clockHalf", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A13", topic: "position", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A12", topic: "pattern", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
      { type: "A14", topic: "clockHalf", max: 10, showSymbols: false, review: true, voiceIds: ["story-plaza-01"] }
    ];
  }
  const topics = ["plane", "solid", "position", "pattern", "compareMeasure", "measureUnits", "daysSeasons", "clock"];
  const topic = topics[order - 1];
  const primaryType = topic === "pattern" ? "A12" : (topic === "plane" || topic === "solid" || topic === "position") ? "A13" : "A14";
  return [
    { type: primaryType, topic, max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
    { type: "A1", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
    { type: primaryType, topic, max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
    { type: "A11", kind: "ordinal", max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
    { type: primaryType, topic, max: 10, showSymbols: false, voiceIds: ["story-plaza-01"] },
    { type: primaryType, topic, max: 10, showSymbols: false, review: true, count: 2, voiceIds: ["story-plaza-01"] }
  ];
}

const lessons = [];
for (let s = 1; s <= 9; s++) {
  const count = STAGE_COUNTS[s - 1];
  for (let o = 1; o <= count; o++) {
    const id = `s${s}-l${String(o).padStart(2, "0")}`;
    const storyBeat = o === 1 ? "open" : o === count ? "close" : "mid";
    const lesson = {
      id,
      stage: s,
      order: o,
      title: makeLessonTitle(s, o),
      storyBeat,
      activities: makeActivities(s, o)
    };
    if (s === 9) lesson.optional = true;
    lessons.push(lesson);
  }
}

const outPath = path.resolve("data/lessons.json");
fs.writeFileSync(outPath, JSON.stringify({ version: 1, lessons }, null, 2) + "\n", "utf8");
console.log(`Generated ${lessons.length} lessons at ${outPath}`);

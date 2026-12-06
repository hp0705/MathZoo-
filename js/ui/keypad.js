import { playCountNote } from "../audio/sfx.js";

/**
 * Render a child-friendly answer keypad (0..10 direct pills when maxVal <= 10,
 * or 0..9 + backspace for multi-digit answers) paired with a hold-to-confirm submit button.
 */
export function renderAnswerKeypad(parentEl, { maxVal = 10, onChange, onSubmit, t }) {
  let currentStr = "";
  let disabled = false;

  const wrap = document.createElement("div");
  wrap.className = "keypad-wrap";

  const grid = document.createElement("div");
  grid.className = "keypad-grid";

  const submitBtn = document.createElement("button");
  submitBtn.type = "button";
  submitBtn.className = "btn-pill btn-primary btn-submit-hold";
  submitBtn.textContent = `${t("ui.check")} ✓`;
  submitBtn.disabled = true;

  const syncUI = () => {
    submitBtn.disabled = disabled || currentStr.length === 0;
    if (maxVal <= 10) {
      grid.querySelectorAll(".keypad-btn").forEach((btn) => {
        btn.classList.toggle("is-selected", btn.dataset.val === currentStr);
      });
    }
    if (onChange) onChange(currentStr);
  };

  if (maxVal <= 10) {
    for (let n = 0; n <= maxVal; n++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "keypad-btn";
      btn.dataset.val = String(n);
      btn.textContent = String(n);
      btn.addEventListener("click", () => {
        if (disabled) return;
        currentStr = String(n);
        playCountNote(n === 0 ? 1 : ((n - 1) % 10) + 1);
        syncUI();
      });
      grid.appendChild(btn);
    }
  } else {
    for (let d = 1; d <= 9; d++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "keypad-btn";
      btn.dataset.val = String(d);
      btn.textContent = String(d);
      btn.addEventListener("click", () => {
        if (disabled) return;
        if (currentStr === "0") currentStr = String(d);
        else if (currentStr.length < 3) currentStr += String(d);
        playCountNote(d);
        syncUI();
      });
      grid.appendChild(btn);
    }
    const zeroBtn = document.createElement("button");
    zeroBtn.type = "button";
    zeroBtn.className = "keypad-btn";
    zeroBtn.dataset.val = "0";
    zeroBtn.textContent = "0";
    zeroBtn.addEventListener("click", () => {
      if (disabled) return;
      if (currentStr === "") currentStr = "0";
      else if (currentStr !== "0" && currentStr.length < 3) currentStr += "0";
      playCountNote(1);
      syncUI();
    });
    grid.appendChild(zeroBtn);

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "keypad-btn keypad-back";
    backBtn.textContent = "⌫";
    backBtn.setAttribute("aria-label", t("ui.clear"));
    backBtn.addEventListener("click", () => {
      if (disabled) return;
      currentStr = currentStr.slice(0, -1);
      syncUI();
    });
    grid.appendChild(backBtn);
  }

  submitBtn.addEventListener("click", () => {
    if (disabled || currentStr.length === 0) return;
    if (onSubmit) onSubmit(Number(currentStr), submitBtn);
  });

  const hintEl = document.createElement("div");
  hintEl.className = "keypad-hint";
  hintEl.textContent = t("ui.keypadHint");

  wrap.append(grid, submitBtn, hintEl);
  parentEl.innerHTML = "";
  parentEl.appendChild(wrap);

  return {
    reset() {
      currentStr = "";
      disabled = false;
      grid.querySelectorAll(".keypad-btn").forEach((b) => { b.disabled = false; });
      submitBtn.classList.remove("is-wrong", "is-correct", "is-holding");
      syncUI();
    },
    setDisabled(val) {
      disabled = Boolean(val);
      grid.querySelectorAll(".keypad-btn").forEach((b) => { b.disabled = disabled; });
      submitBtn.disabled = disabled || currentStr.length === 0;
    }
  };
}

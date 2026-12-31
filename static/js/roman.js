/* Romanised Nepali typing: type "raahadaanee" in any ask box and get राहदानी.

   Follows the romanised Nepali Unicode scheme people already use:
     consonants  k kh g gh ng ch chh j jh yn T Th D Dh N t th d dh n p ph/f b bh m y r l w/v sh Sh s h, ksh gy
     vowels      a aa/A i ee/ii/I u oo/uu/U e ai o au R (ऋ)
     marks       M ं (anusvara)  ~ ँ (chandrabindu)  H ः  . ।  ^ ् (halant)
   Consonants side by side join (sthaan → स्थान); a vowel after a consonant becomes its sign.
   The "अ" button beside each ask box turns it on; the choice is remembered. */
window.NG_ROMAN = (function () {
  "use strict";

  const CONSONANTS = [
    ["ksh", "क्ष"], ["chh", "छ"], ["gy", "ज्ञ"],
    ["kh", "ख"], ["gh", "घ"], ["ng", "ङ"], ["ch", "च"], ["jh", "झ"], ["yn", "ञ"],
    ["Th", "ठ"], ["Dh", "ढ"], ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"], ["sh", "श"], ["Sh", "ष"],
    ["k", "क"], ["g", "ग"], ["c", "च"], ["j", "ज"], ["T", "ट"], ["D", "ड"], ["N", "ण"], ["t", "त"], ["d", "द"], ["n", "न"],
    ["p", "प"], ["f", "फ"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["w", "व"], ["v", "व"], ["s", "स"], ["h", "ह"],
    ["q", "क"], ["x", "क्स"], ["z", "ज"],
  ];
  // [roman, independent vowel, vowel sign after a consonant]
  const VOWELS = [
    ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["ii", "ई", "ी"], ["oo", "ऊ", "ू"], ["uu", "ऊ", "ू"],
    ["A", "आ", "ा"], ["I", "ई", "ी"], ["U", "ऊ", "ू"], ["R", "ऋ", "ृ"],
    ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
  ];
  const MARKS = [["M", "ं"], ["~", "ँ"], ["H", "ः"], [".", "।"], ["^", "्"]];
  const HALANT = "्";

  // Longest match first at each position.
  const TOKENS = [
    ...CONSONANTS.map(([r, d]) => ({ r, d, kind: "c" })),
    ...VOWELS.map(([r, d, sign]) => ({ r, d, sign, kind: "v" })),
    ...MARKS.map(([r, d]) => ({ r, d, kind: "m" })),
  ].sort((a, b) => b.r.length - a.r.length);

  function convert(roman) {
    let out = "";
    let afterConsonant = false;
    for (let i = 0; i < roman.length;) {
      const t = TOKENS.find((x) => roman.startsWith(x.r, i));
      if (!t) { out += roman[i]; i += 1; afterConsonant = false; continue; }
      i += t.r.length;
      if (t.kind === "c") {
        if (afterConsonant) out += HALANT;
        out += t.d;
        afterConsonant = true;
      } else if (t.kind === "v") {
        out += afterConsonant ? t.sign : t.d;
        afterConsonant = false;
      } else {
        out += t.d;
        afterConsonant = false;
      }
    }
    return out;
  }

  const ROMAN_KEY = /^[A-Za-z~^.]$/;

  // Converts as you type, word by word: each word's Roman letters are kept, so "k" then "h"
  // becomes ख rather than क then ह.
  function attach(input) {
    let roman = "";
    let shown = 0;
    const reset = () => { roman = ""; shown = 0; };
    const on = () => document.documentElement.classList.contains("roman-typing");
    const replace = (text) => {
      const end = input.selectionStart;
      input.setRangeText(text, end - shown, end, "end");
      shown = text.length;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    input.addEventListener("beforeinput", (e) => {
      if (!on() || input.selectionStart !== input.selectionEnd) { reset(); return; }
      if (e.inputType === "insertText" && e.data && ROMAN_KEY.test(e.data)) {
        e.preventDefault();
        roman += e.data;
        replace(convert(roman));
      } else if (e.inputType === "deleteContentBackward" && roman) {
        e.preventDefault();
        roman = roman.slice(0, -1);
        replace(convert(roman));
      } else {
        reset();
      }
    });
    ["click", "blur", "keydown"].forEach((type) => input.addEventListener(type, (e) => {
      if (type !== "keydown" || /^(Arrow|Home|End|Escape|Enter)/.test(e.key)) reset();
    }));
  }

  return { convert, attach };
})();

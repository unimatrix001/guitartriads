/* SVG fretboard and mini voicing diagram renderer */
(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, String(attrs[k]));
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  function renderFretboard(container, opts) {
    if (!container) return;
    container.innerHTML = "";

    const fretCount = opts.fretCount || 15;
    const activeSet = new Set(opts.activeStrings || [0, 1, 2, 3, 4, 5]);
    const triadPCs = new Set(opts.triadPCs || []);
    const scalePCs = new Set(opts.scalePCs || []);
    const rootPC = ((opts.rootPC % 12) + 12) % 12;
    const flip = Boolean(opts.flip);

    const leftPad = 56;
    const rightPad = 24;
    const topPad = 28;
    const rowGap = 32;
    const fretWidth = 64;
    const width = leftPad + fretCount * fretWidth + rightPad;
    const height = topPad + 5 * rowGap + 38;

    const svg = el("svg", {
      viewBox: "0 0 " + width + " " + height,
      class: "fretboard-svg",
      width: width
    }, container);

    const stringOrder = flip ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
    const markers = [3, 5, 7, 9, 12, 15];

    // Fret numbers
    for (let f = 1; f <= fretCount; f++) {
      const x = leftPad + (f - 0.5) * fretWidth;
      const t = el("text", { x: x, y: 18, "text-anchor": "middle", class: "fret-num" }, svg);
      t.textContent = String(f);
    }

    // Inlay markers
    markers.forEach(function (f) {
      if (f > fretCount) return;
      const x = leftPad + (f - 0.5) * fretWidth;
      if (f === 12) {
        el("circle", { cx: x, cy: topPad + rowGap * 1.5, r: 5, class: "marker" }, svg);
        el("circle", { cx: x, cy: topPad + rowGap * 3.5, r: 5, class: "marker" }, svg);
      } else {
        el("circle", { cx: x, cy: topPad + rowGap * 2.5, r: 5, class: "marker" }, svg);
      }
    });

    // Nut & fret wires
    el("line", {
      x1: leftPad, y1: topPad, x2: leftPad, y2: topPad + 5 * rowGap,
      class: "nut"
    }, svg);

    for (let f = 1; f <= fretCount; f++) {
      const x = leftPad + f * fretWidth;
      el("line", {
        x1: x, y1: topPad, x2: x, y2: topPad + 5 * rowGap,
        class: "fret-line"
      }, svg);
    }

    // Strings & notes
    stringOrder.forEach(function (sIdx, row) {
      const y = topPad + row * rowGap;
      const isActiveString = activeSet.has(sIdx);
      const thickness = 1.1 + (5 - sIdx) * 0.35;

      const sLabel = el("text", {
        x: 20, y: y + 4,
        "text-anchor": "middle",
        class: "string-label",
        opacity: isActiveString ? "1" : "0.35"
      }, svg);
      sLabel.textContent = Theory.STRING_NAMES[sIdx];

      el("line", {
        x1: leftPad, y1: y, x2: leftPad + fretCount * fretWidth, y2: y,
        class: "string-line",
        "stroke-width": thickness,
        opacity: isActiveString ? "0.85" : "0.22"
      }, svg);

      const openMidi = Theory.TUNING_MIDI[sIdx];

      for (let f = 0; f <= fretCount; f++) {
        const midi = openMidi + f;
        const pc = midi % 12;
        const isRoot = pc === rootPC;
        const isTriad = triadPCs.has(pc);
        const isScale = scalePCs.has(pc);

        if (!isTriad && !isScale && !opts.showGhost) continue;

        const cx = f === 0 ? leftPad - 16 : leftPad + (f - 0.5) * fretWidth;
        const roleClass = isRoot ? "root" : isTriad ? "chord" : isScale ? "scale" : "ghost";

        const g = el("g", {
          class: "note " + roleClass,
          opacity: isActiveString ? "1" : "0.2",
          style: "cursor:pointer"
        }, svg);

        el("circle", { cx: cx, cy: y, r: 12, class: "note-circle" }, g);

        const label = opts.displayMode === "interval"
          ? Theory.intervalLabel(((pc - rootPC) % 12 + 12) % 12)
          : Theory.noteName(pc, opts.preferFlats);

        const txt = el("text", {
          x: cx, y: y + 3.5,
          "text-anchor": "middle",
          class: "note-text main"
        }, g);
        txt.textContent = label;

        g.addEventListener("click", function () {
          if (global.AudioEngine) global.AudioEngine.pluckMidi(midi, 1.0, 0.16);
        });
      }
    });
  }

  function renderChordDiagram(container, voicing, opts) {
    if (!container || !voicing) return;
    container.innerHTML = "";

    const big = Boolean(opts && opts.big);
    const width = big ? 220 : 124;
    const height = big ? 175 : 114;
    const padY = big ? 28 : 20;
    const cols = 5;
    const rows = 4;
    const minFret = Math.max(1, voicing.baseFret);
    const showNut = voicing.baseFret <= 1;
    const padRight = big ? 30 : 18;
    const padLeft = showNut ? padRight : (big ? 46 : 32);
    const colGap = (width - padLeft - padRight) / cols;
    const rowGap = (height - padY - 20) / rows;

    const svg = el("svg", {
      viewBox: "0 0 " + width + " " + height,
      class: "chord-svg",
      width: width
    }, container);

    if (!showNut) {
      const ft = el("text", {
        x: big ? 8 : 4,
        y: padY + rowGap * 0.5 + (big ? 4 : 3),
        class: "cd-fretnum"
      }, svg);
      ft.textContent = minFret + "fr";
    }

    for (let r = 0; r <= rows; r++) {
      const y = padY + r * rowGap;
      el("line", {
        x1: padLeft, y1: y, x2: padLeft + cols * colGap, y2: y,
        class: (r === 0 && showNut) ? "cd-nut" : "cd-fret"
      }, svg);
    }

    for (let c = 0; c <= cols; c++) {
      const x = padLeft + c * colGap;
      el("line", { x1: x, y1: padY, x2: x, y2: padY + rows * rowGap, class: "cd-string" }, svg);
    }

    const activeMap = {};
    voicing.notes.forEach(function (n) { activeMap[n.stringIndex] = n; });

    for (let s = 0; s < 6; s++) {
      const x = padLeft + (5 - s) * colGap;
      const n = activeMap[s];
      if (!n) {
        const m = el("text", { x: x, y: padY - 6, "text-anchor": "middle", class: "cd-mute" }, svg);
        m.textContent = "×";
      } else if (n.fret === 0) {
        el("circle", { cx: x, cy: padY - 9, r: big ? 5 : 3.5, class: "cd-open" }, svg);
      } else {
        const fretRow = Math.min(rows, Math.max(1, n.fret - minFret + 1));
        const cy = padY + (fretRow - 0.5) * rowGap;
        el("circle", { cx: x, cy: cy, r: big ? 8 : 5.5, class: "cd-dot" }, svg);
      }
    }
  }

  global.renderFretboard = renderFretboard;
  global.renderChordDiagram = renderChordDiagram;
})(window);
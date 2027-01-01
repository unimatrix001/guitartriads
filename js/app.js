/* UI wiring for Guitar Triads Tutor */
(function () {
  "use strict";

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };

  const state = {
    triad: {
      root: 0,
      quality: "maj",
      stringSet: "e-B-G",
      inversion: "all",
      displayMode: "interval",
      flats: false,
      fretCount: 15,
      ghost: false,
      flip: false
    },
    selectedVoicing: 0,
    cs: {
      root: 0,
      quality: "maj",
      stringSet: "e-B-G",
      scaleId: "ionian"
    }
  };

  function fillSelect(sel, items) {
    if (!sel) return;
    sel.innerHTML = items.map(function (it) {
      return '<option value="' + it.value + '">' + it.label + "</option>";
    }).join("");
  }

  function pills(names, firstAccent) {
    return '<span class="pills">' + names.map(function (n, i) {
      return '<span class="pill' + (firstAccent && i === 0 ? " deg" : "") + '">' + n + "</span>";
    }).join("") + "</span>";
  }

  function currentVoicings() {
    const t = state.triad;
    return Theory.findVoicings(t.root, t.quality, t.stringSet, t.inversion, t.fretCount);
  }

  function renderTriad() {
    const t = state.triad;
    const q = Theory.getQuality(t.quality);
    const set = Theory.STRING_SETS[t.stringSet] || Theory.STRING_SETS["e-B-G"];
    const triadPCs = Theory.triadPitchClasses(t.root, t.quality);
    const voicings = currentVoicings();

    if (state.selectedVoicing >= voicings.length) state.selectedVoicing = 0;

    renderFretboard($("#triad-fretboard"), {
      rootPC: t.root,
      triadPCs: triadPCs,
      scalePCs: [],
      activeStrings: set.indices,
      displayMode: t.displayMode,
      preferFlats: t.flats,
      fretCount: t.fretCount,
      showGhost: t.ghost,
      flip: t.flip
    });

    const title = Theory.triadName(t.root, t.quality, t.flats) + " Triad";
    const tones = q.intervals.map(function (iv) { return Theory.noteName(t.root + iv, t.flats); });

    $("#triad-info").innerHTML =
      '<div class="info-head">' + title + " · " + set.label + "</div>" +
      '<div class="info-row"><span class="info-label">Notes</span>' + pills(tones, true) + "</div>" +
      '<div class="info-row"><span class="info-label">Degrees</span>' +
        '<span class="pills">' + q.degrees.map(function (d) {
          return '<span class="pill deg">' + d + "</span>";
        }).join("") + "</span></div>";

    renderVoicingsGrid(voicings);
    renderVoicingDetail(voicings);

    $$("#triad-display button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.mode === t.displayMode);
    });
    $("#triad-ghost").setAttribute("aria-pressed", String(t.ghost));
    $("#triad-flip").setAttribute("aria-pressed", String(t.flip));
    $("#triad-accidental").setAttribute("aria-pressed", String(t.flats));
  }

  function renderVoicingsGrid(voicings) {
    const grid = $("#voicing-grid");
    if (!grid) return;

    grid.innerHTML = voicings.map(function (v, idx) {
      const tones = v.notes.map(function (n) { return Theory.noteName(n.pc, state.triad.flats); }).join(" ");
      return '<button class="chord-card' + (idx === state.selectedVoicing ? " active" : "") + '" data-idx="' + idx + '">' +
        '<span class="chord-name">' + v.inversion + "</span>" +
        '<span class="chord-slot" data-slot="' + idx + '"></span>' +
        '<span class="chord-tones">' + tones + "</span>" +
      "</button>";
    }).join("");

    voicings.forEach(function (v, idx) {
      const slot = grid.querySelector('[data-slot="' + idx + '"]');
      if (slot) renderChordDiagram(slot, v, { big: false });
    });

    $$(".chord-card", grid).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedVoicing = parseInt(btn.dataset.idx, 10);
        const v = voicings[state.selectedVoicing];
        if (v && global.AudioEngine) AudioEngine.playArpeggio(v.midiList, 160);
        renderTriad();
      });
    });
  }

  function renderVoicingDetail(voicings) {
    const detail = $("#voicing-detail");
    if (!detail) return;
    const v = voicings[state.selectedVoicing];
    if (!v) {
      detail.innerHTML = '<p class="desc">No voicings found for this filter.</p>';
      return;
    }

    const q = Theory.getQuality(state.triad.quality);
    const scales = Theory.recommendedScales(state.triad.quality);
    const shapeText = v.notes.map(function (n) {
      return Theory.STRING_NAMES[n.stringIndex] + ":" + n.fret;
    }).join("  ");

    detail.innerHTML =
      '<div class="detail-head"><h3>' + Theory.triadName(state.triad.root, state.triad.quality, state.triad.flats) +
        '</h3><span class="badge">' + v.inversion + "</span></div>" +
      '<div class="detail-diagram" id="detail-diagram"></div>' +
      '<div class="info-row"><span class="info-label">Frets</span><span class="pill">' + shapeText + "</span></div>" +
      '<div class="detail-block"><span class="info-label">Scales</span>' +
        '<div class="chips">' + scales.map(function (sc) {
          return '<button class="chip" data-scale="' + sc.id + '">' + sc.name + "</button>";
        }).join("") + "</div></div>" +
      '<button class="btn primary" id="play-voicing">Arpeggiate Voicing</button>';

    renderChordDiagram($("#detail-diagram"), v, { big: true });

    $("#play-voicing").addEventListener("click", function () {
      if (global.AudioEngine) AudioEngine.playArpeggio(v.midiList, 180);
    });

    $$(".chip", detail).forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.cs = {
          root: state.triad.root,
          quality: state.triad.quality,
          stringSet: state.triad.stringSet,
          scaleId: chip.dataset.scale
        };
        syncCSControls();
        switchTab("triadscale");
      });
    });
  }

  function renderTriadScale() {
    const cs = state.cs;
    const q = Theory.getQuality(cs.quality);
    const set = Theory.STRING_SETS[cs.stringSet] || Theory.STRING_SETS["e-B-G"];
    const scales = Theory.recommendedScales(cs.quality);
    if (!scales.some(function (s) { return s.id === cs.scaleId; })) {
      cs.scaleId = scales[0] ? scales[0].id : "ionian";
    }
    const scale = Theory.getScale(cs.scaleId);

    $("#cs-chord-notes").innerHTML =
      '<div class="detail-head"><h3>' + Theory.triadName(cs.root, cs.quality, false) +
        '</h3><span class="badge">' + q.label + "</span></div>" +
      '<div class="info-row"><span class="info-label">Set</span><span class="pill">' + set.label + "</span></div>";

    $("#cs-scale-list").innerHTML =
      '<span class="info-label">Scales over triad</span>' +
      '<div class="chips vertical">' + scales.map(function (sc) {
        return '<button class="chip' + (sc.id === cs.scaleId ? " active" : "") + '" data-scale="' + sc.id + '">' +
          '<span class="chip-name">' + sc.name + "</span>" +
        "</button>";
      }).join("") + "</div>";

    $$(".chip", $("#cs-scale-list")).forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.cs.scaleId = chip.dataset.scale;
        renderTriadScale();
      });
    });

    renderFretboard($("#cs-fretboard"), {
      rootPC: cs.root,
      triadPCs: Theory.triadPitchClasses(cs.root, cs.quality),
      scalePCs: scale.intervals.map(function (iv) { return (cs.root + iv) % 12; }),
      activeStrings: set.indices,
      displayMode: "interval",
      preferFlats: false,
      fretCount: 15
    });

    $("#cs-info").innerHTML =
      '<div class="info-head">' + Theory.noteName(cs.root, false) + " " + scale.name + "</div>" +
      '<p class="desc">' + scale.desc + "</p>";
  }

  function syncCSControls() {
    if ($("#cs-root")) $("#cs-root").value = String(state.cs.root);
    if ($("#cs-quality")) $("#cs-quality").value = state.cs.quality;
    if ($("#cs-stringset")) $("#cs-stringset").value = state.cs.stringSet;
  }

  function switchTab(name) {
    if (global.AudioEngine) AudioEngine.stopSequence();
    $$(".tab").forEach(function (t) { t.classList.toggle("active", t.dataset.tab === name); });
    $$(".tab-panel").forEach(function (p) { p.classList.toggle("active", p.id === "tab-" + name); });
    if (name === "triads") renderTriad();
    else renderTriadScale();
  }

  function init() {
    const rootItems = Theory.NOTES_SHARP.map(function (n, i) { return { value: i, label: n }; });
    const qualItems = Theory.QUALITY_ORDER.map(function (k) {
      return { value: k, label: Theory.TRIAD_QUALITIES[k].label };
    });
    const setItems = Theory.STRING_SET_ORDER.map(function (k) {
      return { value: k, label: Theory.STRING_SETS[k].label };
    });
    const invItems = Theory.INVERSIONS.map(function (x) {
      return { value: x.id, label: x.label };
    });

    fillSelect($("#triad-root"), rootItems);
    fillSelect($("#triad-quality"), qualItems);
    fillSelect($("#triad-stringset"), setItems);
    fillSelect($("#triad-inversion"), invItems);
    fillSelect($("#cs-root"), rootItems);
    fillSelect($("#cs-quality"), qualItems);
    fillSelect($("#cs-stringset"), setItems);

    $("#triad-root").value = String(state.triad.root);
    $("#triad-quality").value = state.triad.quality;
    $("#triad-stringset").value = state.triad.stringSet;
    $("#triad-inversion").value = state.triad.inversion;
    syncCSControls();

    $("#triad-root").addEventListener("change", function (e) {
      state.triad.root = parseInt(e.target.value, 10); state.selectedVoicing = 0; renderTriad();
    });
    $("#triad-quality").addEventListener("change", function (e) {
      state.triad.quality = e.target.value; state.selectedVoicing = 0; renderTriad();
    });
    $("#triad-stringset").addEventListener("change", function (e) {
      state.triad.stringSet = e.target.value; state.selectedVoicing = 0; renderTriad();
    });
    $("#triad-inversion").addEventListener("change", function (e) {
      state.triad.inversion = e.target.value; state.selectedVoicing = 0; renderTriad();
    });
    $("#triad-frets").addEventListener("change", function (e) {
      state.triad.fretCount = parseInt(e.target.value, 10); renderTriad();
    });

    $$("#triad-display button").forEach(function (b) {
      b.addEventListener("click", function () { state.triad.displayMode = b.dataset.mode; renderTriad(); });
    });
    $("#triad-ghost").addEventListener("click", function () { state.triad.ghost = !state.triad.ghost; renderTriad(); });
    $("#triad-flip").addEventListener("click", function () { state.triad.flip = !state.triad.flip; renderTriad(); });
    $("#triad-accidental").addEventListener("click", function () { state.triad.flats = !state.triad.flats; renderTriad(); });

    $("#play-inversions").addEventListener("click", function () {
      const list = currentVoicings();
      if (global.AudioEngine) {
        AudioEngine.playInversions(list, function (v, idx) {
          state.selectedVoicing = idx;
          renderTriad();
        });
      }
    });

    $("#cs-root").addEventListener("change", function (e) {
      state.cs.root = parseInt(e.target.value, 10); renderTriadScale();
    });
    $("#cs-quality").addEventListener("change", function (e) {
      state.cs.quality = e.target.value;
      const rec = Theory.recommendedScales(state.cs.quality);
      state.cs.scaleId = rec[0] ? rec[0].id : "ionian";
      renderTriadScale();
    });
    $("#cs-stringset").addEventListener("change", function (e) {
      state.cs.stringSet = e.target.value; renderTriadScale();
    });

    $$(".tab").forEach(function (t) {
      t.addEventListener("click", function () { switchTab(t.dataset.tab); });
    });

    renderTriad();
    renderTriadScale();
  }

  init();
})();
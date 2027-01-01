/* Triad theory, inversions, string sets, and scale recommendations */
(function (global) {
  "use strict";

  const NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTES_FLAT  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  // Standard tuning MIDI note numbers from low E (index 0) to high e (index 5)
  const TUNING_MIDI = [40, 45, 50, 55, 59, 64];
  const STRING_NAMES = ["E", "A", "D", "G", "B", "e"];

  const STRING_SETS = {
    "all":    { id: "all",    label: "All Strings", indices: [0, 1, 2, 3, 4, 5] },
    "e-B-G":  { id: "e-B-G",  label: "e-B-G (Top)",   indices: [5, 4, 3] },
    "B-G-D":  { id: "B-G-D",  label: "B-G-D",         indices: [4, 3, 2] },
    "G-D-A":  { id: "G-D-A",  label: "G-D-A",         indices: [3, 2, 1] },
    "D-A-E":  { id: "D-A-E",  label: "D-A-E (Low)",   indices: [2, 1, 0] }
  };

  const STRING_SET_ORDER = ["e-B-G", "B-G-D", "G-D-A", "D-A-E", "all"];

  const TRIAD_QUALITIES = {
    maj: {
      id: "maj",
      label: "Major",
      symbol: "",
      intervals: [0, 4, 7],
      degrees: ["1", "3", "5"],
      scales: ["ionian", "lydian", "mixolydian"]
    },
    min: {
      id: "min",
      label: "Minor",
      symbol: "m",
      intervals: [0, 3, 7],
      degrees: ["1", "b3", "5"],
      scales: ["aeolian", "dorian", "phrygian"]
    },
    dim: {
      id: "dim",
      label: "Diminished",
      symbol: "dim",
      intervals: [0, 3, 6],
      degrees: ["1", "b3", "b5"],
      scales: ["locrian", "harmonic-minor"]
    },
    aug: {
      id: "aug",
      label: "Augmented",
      symbol: "aug",
      intervals: [0, 4, 8],
      degrees: ["1", "3", "#5"],
      scales: ["lydian-aug", "whole-tone"]
    }
  };

  const QUALITY_ORDER = ["maj", "min", "dim", "aug"];

  const INVERSIONS = [
    { id: "all",  label: "All",     bassIndex: null },
    { id: "root", label: "Root",    bassIndex: 0 },
    { id: "1st",  label: "1st Inv", bassIndex: 1 },
    { id: "2nd",  label: "2nd Inv", bassIndex: 2 }
  ];

  const SCALES = [
    { id: "ionian",         name: "Major (Ionian)",     cat: "Diatonic", intervals: [0, 2, 4, 5, 7, 9, 11], desc: "Bright, resolved foundation for major triads." },
    { id: "dorian",         name: "Dorian",             cat: "Diatonic", intervals: [0, 2, 3, 5, 7, 9, 10], desc: "Minor scale with a raised 6th; great over minor triads." },
    { id: "phrygian",       name: "Phrygian",           cat: "Diatonic", intervals: [0, 1, 3, 5, 7, 8, 10], desc: "Dark b2 color suited to minor and Spanish-flavored vamps." },
    { id: "lydian",         name: "Lydian",             cat: "Diatonic", intervals: [0, 2, 4, 6, 7, 9, 11], desc: "Shimmering #4 over major triads." },
    { id: "mixolydian",     name: "Mixolydian",         cat: "Diatonic", intervals: [0, 2, 4, 5, 7, 9, 10], desc: "Bluesy dominant color over major triads." },
    { id: "aeolian",        name: "Natural Minor",      cat: "Diatonic", intervals: [0, 2, 3, 5, 7, 8, 10], desc: "Standard minor scale aligning with minor triads." },
    { id: "locrian",        name: "Locrian",            cat: "Diatonic", intervals: [0, 1, 3, 5, 6, 8, 10], desc: "Tense b5 palette fitting diminished triads." },
    { id: "harmonic-minor", name: "Harmonic Minor",     cat: "Other",    intervals: [0, 2, 3, 5, 7, 8, 11], desc: "Classical minor with a leading tone; pairs with dim/aug colors." },
    { id: "lydian-aug",     name: "Lydian Augmented",   cat: "Other",    intervals: [0, 2, 4, 6, 8, 9, 11], desc: "Raised 5th fits augmented triads naturally." },
    { id: "whole-tone",     name: "Whole Tone",         cat: "Other",    intervals: [0, 2, 4, 6, 8, 10],     desc: "Symmetrical augmented color across the neck." }
  ];

  const SCALE_CATEGORIES = ["Diatonic", "Other"];

  function noteName(pc, preferFlats) {
    const idx = ((pc % 12) + 12) % 12;
    return preferFlats ? NOTES_FLAT[idx] : NOTES_SHARP[idx];
  }

  function intervalLabel(semitones) {
    const map = {
      0: "R", 1: "b2", 2: "2", 3: "b3", 4: "3", 5: "4",
      6: "b5", 7: "5", 8: "#5", 9: "6", 10: "b7", 11: "7"
    };
    return map[((semitones % 12) + 12) % 12] || String(semitones);
  }

  function getQuality(id) {
    return TRIAD_QUALITIES[id] || TRIAD_QUALITIES.maj;
  }

  function getScale(id) {
    return SCALES.find(function (s) { return s.id === id; }) || SCALES[0];
  }

  function triadPitchClasses(rootPC, qualityId) {
    const q = getQuality(qualityId);
    return q.intervals.map(function (iv) { return (rootPC + iv) % 12; });
  }

  function triadName(rootPC, qualityId, preferFlats) {
    const q = getQuality(qualityId);
    return noteName(rootPC, preferFlats) + q.symbol;
  }

  function inversionLabel(rootPC, qualityId, bassPC, preferFlats) {
    const q = getQuality(qualityId);
    const rel = ((bassPC - rootPC) % 12 + 12) % 12;
    if (rel === q.intervals[0]) return "Root";
    if (rel === q.intervals[1]) return "1st Inv";
    if (rel === q.intervals[2]) return "2nd Inv";
    return "Inv";
  }

  function recommendedScales(qualityId) {
    const q = getQuality(qualityId);
    return q.scales.map(getScale);
  }

  // Finds compact 3-note triad voicings on a given string set across frets 0..maxFret
  function findVoicings(rootPC, qualityId, stringSetId, inversionId, maxFret) {
    const set = STRING_SETS[stringSetId] || STRING_SETS["e-B-G"];
    const targetStrings = set.id === "all" ? [3, 4, 5] : set.indices.slice().sort(function (a, b) { return a - b; });
    const q = getQuality(qualityId);
    const pcs = triadPitchClasses(rootPC, qualityId);
    const invDef = INVERSIONS.find(function (x) { return x.id === inversionId; }) || INVERSIONS[0];
    const targetBassPC = invDef.bassIndex === null ? null : (rootPC + q.intervals[invDef.bassIndex]) % 12;

    const results = [];
    const spanLimit = 5;

    for (let baseFret = 0; baseFret <= maxFret; baseFret++) {
      // Enumerate candidate frets per string in the 3-string group
      const perString = targetStrings.map(function (sIdx) {
        const openPC = TUNING_MIDI[sIdx] % 12;
        const cands = [];
        for (let f = Math.max(0, baseFret - 1); f <= Math.min(maxFret, baseFret + spanLimit); f++) {
          const pc = (openPC + f) % 12;
          if (pcs.indexOf(pc) !== -1) {
            cands.push({ stringIndex: sIdx, fret: f, pc: pc, midi: TUNING_MIDI[sIdx] + f });
          }
        }
        return cands;
      });

      if (perString.some(function (arr) { return arr.length === 0; })) continue;

      for (const n0 of perString[0]) {
        for (const n1 of perString[1]) {
          for (const n2 of perString[2]) {
            const notes = [n0, n1, n2];
            const distinctPCs = new Set(notes.map(function (n) { return n.pc; }));
            if (distinctPCs.size !== 3) continue;

            const fretsOnly = notes.map(function (n) { return n.fret; }).filter(function (f) { return f > 0; });
            const span = fretsOnly.length ? (Math.max.apply(null, fretsOnly) - Math.min.apply(null, fretsOnly)) : 0;
            if (span > 4) continue;

            const bassPC = notes[0].pc;
            if (targetBassPC !== null && bassPC !== targetBassPC) continue;

            const invName = inversionLabel(rootPC, qualityId, bassPC, false);
            const key = targetStrings.join(",") + ":" + notes.map(function (n) { return n.fret; }).join("-");
            if (!results.some(function (r) { return r.key === key; })) {
              results.push({
                key: key,
                stringSet: set.id,
                strings: targetStrings,
                notes: notes,
                baseFret: Math.min.apply(null, notes.map(function (n) { return n.fret; })),
                inversion: invName,
                midiList: notes.map(function (n) { return n.midi; })
              });
            }
          }
        }
      }
    }

    results.sort(function (a, b) { return a.baseFret - b.baseFret; });
    return results.slice(0, 12);
  }

  global.Theory = {
    NOTES_SHARP: NOTES_SHARP,
    NOTES_FLAT: NOTES_FLAT,
    TUNING_MIDI: TUNING_MIDI,
    STRING_NAMES: STRING_NAMES,
    STRING_SETS: STRING_SETS,
    STRING_SET_ORDER: STRING_SET_ORDER,
    TRIAD_QUALITIES: TRIAD_QUALITIES,
    QUALITY_ORDER: QUALITY_ORDER,
    INVERSIONS: INVERSIONS,
    SCALES: SCALES,
    SCALE_CATEGORIES: SCALE_CATEGORIES,
    noteName: noteName,
    intervalLabel: intervalLabel,
    getQuality: getQuality,
    getScale: getScale,
    triadPitchClasses: triadPitchClasses,
    triadName: triadName,
    inversionLabel: inversionLabel,
    recommendedScales: recommendedScales,
    findVoicings: findVoicings
  };
})(window);
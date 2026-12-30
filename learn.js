// "Learn" modal: chapters on the circle of fifths and jazz chords, illustrated with small pianos.
(function () {
  const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];

  // Keys are semitones above the left C (0 to 23).
  function scale(tonic, mode, caption) {
    const notes = KeyFinder.spellScale(tonic, mode);
    const steps = mode === "major" ? [0, 2, 4, 5, 7, 9, 11, 12] : [0, 2, 3, 5, 7, 8, 10, 12];
    const marks = steps.map((step, i) => [tonic + step, notes[i % 7].label]);
    return { caption: caption || KeyFinder.keyName(tonic, mode), marks: marks };
  }

  function notes(caption, marks) {
    return { caption: caption, marks: marks };
  }

  const CHAPTERS = [
    {
      title: "Twelve notes",
      text: [
        "A piano repeats the same twelve notes over and over: seven white keys and five black keys.",
        "The step from any key to its nearest neighbour, black or white, is a half step. Two half steps make a whole step.",
        "Each black key has two names. The one between C and D is C♯ (C sharp, a half step above C) or D♭ (D flat, a half step below D).",
      ],
      pianos: [
        notes("All twelve notes, one half step apart", ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"].map((n, i) => [i, n])),
      ],
    },
    {
      title: "The major scale",
      text: [
        "A major scale follows one pattern of steps: whole, whole, half, whole, whole, whole, half.",
        "Start on C and the pattern lands on white keys only. That is why C major has no sharps or flats, and why it sits at the top of the circle.",
        "The first note of a scale is the tonic, the note that feels like home. It is shown in darker red.",
      ],
      pianos: [scale(0, "major")],
    },
    {
      title: "The fifth",
      text: [
        "A fifth reaches from the first note of a scale to the fifth note. From C, count C, D, E, F, G. The fifth is G.",
        "On the piano that is always seven half steps, wherever you start.",
      ],
      pianos: [
        notes("C up a fifth to G", [[0, "C"], [7, "G"]]),
        notes("G up a fifth to D", [[7, "G"], [14, "D"]]),
      ],
    },
    {
      title: "Building the circle",
      text: [
        "Keep going up in fifths: C, G, D, A, E, B, F♯, D♭, A♭, E♭, B♭, F, and you are back at C.",
        "After twelve fifths you have visited every note exactly once. Arranged like a clock, this is the outer ring of the circle.",
        "Each step clockwise changes only one note of the scale. From C major to G major, F becomes F♯.",
      ],
      pianos: [scale(0, "major"), scale(7, "major")],
    },
    {
      title: "Sharp keys",
      text: [
        "Going clockwise, every step adds one sharp: G has one, D has two, A has three, E has four, B has five, F♯ has six.",
        "Sharps always arrive in the same order: F♯, C♯, G♯, D♯, A♯, E♯. The order is itself a chain of fifths.",
        "The new sharp is always the seventh note of the new scale, a half step below the tonic.",
      ],
      pianos: [scale(2, "major"), scale(9, "major")],
    },
    {
      title: "Flat keys",
      text: [
        "Going anticlockwise means going down in fifths, and every step adds one flat: F has one, B♭ two, E♭ three, A♭ four, D♭ five, G♭ six.",
        "Flats arrive in the order B♭, E♭, A♭, D♭, G♭, C♭: the sharp order backwards.",
        "The new flat is always the fourth note of the new scale.",
      ],
      pianos: [scale(5, "major"), scale(10, "major")],
    },
    {
      title: "Reading key signatures",
      text: [
        "With sharps, go a half step up from the last sharp to find the major key. Three sharps are F♯, C♯, G♯. Above G♯ is A: A major.",
        "With flats, the second to last flat names the major key. Three flats are B♭, E♭, A♭. The second to last is E♭: E♭ major.",
        "The one exception to learn by heart: a single flat is F major.",
      ],
      pianos: [scale(9, "major", "Three sharps: A major"), scale(3, "major", "Three flats: E♭ major")],
    },
    {
      title: "Relative minors",
      text: [
        "The inner ring holds the minor keys. Each shares all its notes with the major key outside it.",
        "To find the relative minor, start on the sixth note of the major scale, or go three half steps down from the tonic.",
        "A minor uses the same white keys as C major, but A feels like home, so the mood is darker.",
      ],
      pianos: [scale(0, "major"), scale(9, "minor")],
    },
    {
      title: "Chords from neighbours",
      text: [
        "The three main chords of a key sit side by side on the circle: the key itself, one step anticlockwise and one step clockwise.",
        "In C major these are C, F and G, also called I, IV and V. Countless songs need nothing else.",
        "The three minor chords below them (Dm, Am, Em) fit the same key.",
      ],
      pianos: [
        notes("F major chord (IV)", [[5, "F"], [9, "A"], [12, "C"]]),
        notes("C major chord (I)", [[0, "C"], [4, "E"], [7, "G"]]),
        notes("G major chord (V)", [[7, "G"], [11, "B"], [14, "D"]]),
      ],
    },
    {
      title: "Jazz chords",
      render: renderJazzChords,
    },
  ];

  const ROOTS = [["C", 0], ["D♭", 1], ["D", 2], ["E♭", 3], ["E", 4], ["F", 5], ["F♯", 6], ["G", 7], ["A♭", 8], ["A", 9], ["B♭", 10], ["B", 11]];
  const LETTER_PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const ACCIDENTALS = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" };
  const JAZZ_CHORDS = [
    {
      symbol: "maj7",
      name: "Major seventh",
      intervals: [0, 4, 7, 11],
      formula: "1 – 3 – 5 – 7: a major triad plus the major seventh, one half step below the root.",
      text: [
        "Warm, dreamy and settled. The seventh sits a half step under the root, which gives the chord its soft, sweet edge.",
        "It is the jazz version of the home chord (I) in a major key, and of the IV chord. In C major: Cmaj7 and Fmaj7.",
      ],
    },
    {
      symbol: "m7",
      name: "Minor seventh",
      intervals: [0, 3, 7, 10],
      formula: "1 – ♭3 – 5 – ♭7: a minor triad plus the minor seventh, a whole step below the root.",
      text: [
        "Mellow and smooth. It is the most common chord in jazz, and sits on the second (ii), third (iii) and sixth (vi) notes of a major scale.",
        "In C major: Dm7, Em7 and Am7. The ii chord is the one that usually leads into the V7.",
      ],
    },
    {
      symbol: "7",
      name: "Dominant seventh",
      intervals: [0, 4, 7, 10],
      formula: "1 – 3 – 5 – ♭7: a major triad plus the minor seventh.",
      text: [
        "Tense and bluesy. The third and the seventh pull against each other, and the chord wants to resolve.",
        "It is the V chord. In C major that is G7, which resolves to Cmaj7. The classic jazz move is ii – V – I: Dm7, G7, Cmaj7.",
      ],
    },
  ];
  let jazzRoot = 0;
  let jazzChord = 0;

  // Spells each chord tone on its own letter (root, third, fifth, seventh).
  function spellChord(root, intervals) {
    const rootName = ROOTS.find((r) => r[1] === root)[0];
    const start = LETTERS.indexOf(rootName[0]);
    return intervals.map((interval, i) => {
      const letter = LETTERS[(start + i * 2) % 7];
      const offset = (((root + interval - LETTER_PCS[letter]) % 12) + 18) % 12 - 6;
      return letter + ACCIDENTALS[offset];
    });
  }

  function buttonRow(label, items, selected, onPick, parent) {
    const row = el("div", "choice-row", "", parent);
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    items.forEach((item, i) => {
      const button = el("button", "", item, row);
      button.type = "button";
      button.setAttribute("aria-pressed", String(i === selected));
      button.addEventListener("click", () => onPick(i));
    });
    return row;
  }

  function renderJazzChords(parent) {
    const intro = el("p", "", "Three seventh chords cover most of jazz. Pick a root and a chord type, then press Play.", parent);
    intro.className = "jazz-intro";
    const detail = el("div", "jazz-detail");
    const rows = el("div", "choice-rows", "", parent);
    buttonRow("Root note", ROOTS.map((r) => r[0]), jazzRoot, (i) => {
      jazzRoot = i;
      refresh();
    }, rows);
    buttonRow("Chord type", JAZZ_CHORDS.map((c) => c.symbol), jazzChord, (i) => {
      jazzChord = i;
      refresh();
    }, rows);
    parent.appendChild(detail);

    function refresh() {
      const root = ROOTS[jazzRoot];
      const chord = JAZZ_CHORDS[jazzChord];
      const names = spellChord(root[1], chord.intervals);
      const title = root[0] + chord.symbol;
      [...rows.children[0].children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === jazzRoot)));
      [...rows.children[1].children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === jazzChord)));
      detail.replaceChildren();
      const heading = el("div", "jazz-title", "", detail);
      el("h4", "", title + " · " + chord.name, heading);
      const play = el("button", "play-chord", "▶", heading);
      play.type = "button";
      play.setAttribute("aria-label", "Play " + title);
      play.title = "Play " + title;
      el("p", "jazz-notes", names.join("  ·  "), detail);
      el("p", "", chord.formula, detail);
      for (const paragraph of chord.text) el("p", "", paragraph, detail);
      const marks = chord.intervals.map((interval, i) => [root[1] + interval, names[i]]);
      detail.appendChild(miniPiano({ caption: title, marks: marks }));
      play.addEventListener("click", () => {
        // The mini piano starts at C3, MIDI 48.
        if (window.playMidiNote) marks.forEach((mark) => window.playMidiNote(48 + mark[0]));
      });
    }
    refresh();
  }

  const dialog =document.getElementById("learn");
  const navEl = document.getElementById("learn-nav");
  const bodyEl = document.getElementById("learn-body");
  const prevButton = document.getElementById("learn-prev");
  const nextButton = document.getElementById("learn-next");
  let current = 0;

  function el(tag, className, text, parent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function miniPiano(spec) {
    const figure = el("figure");
    el("figcaption", "", spec.caption, figure);
    const frame = el("div", "piano-frame", "", figure);
    const piano = el("div", "piano mini", "", frame);
    piano.setAttribute("role", "img");
    piano.setAttribute("aria-label", spec.caption + ": " + spec.marks.map((mark) => mark[1]).join(", "));
    const labels = new Map(spec.marks);
    const tonic = spec.marks[0][0];

    function key(className, position, parent) {
      const node = el("div", className, "", parent);
      if (!labels.has(position)) return node;
      node.classList.add("in-scale");
      // The top note of a scale is the tonic again.
      if (position % 12 === tonic % 12) node.classList.add("tonic");
      el("span", "key-label", labels.get(position), node);
      return node;
    }

    for (let position = 0; position < 24; position++) {
      if (!WHITE_PCS.includes(position % 12)) continue;
      const white = key("white-key", position, piano);
      if (position < 23 && !WHITE_PCS.includes((position + 1) % 12)) key("black-key", position + 1, white);
    }
    return figure;
  }

  function show(index) {
    current = index;
    const chapter = CHAPTERS[index];
    bodyEl.replaceChildren();
    el("h3", "", index + 1 + ". " + chapter.title, bodyEl);
    if (chapter.render) {
      chapter.render(bodyEl);
    } else {
      for (const paragraph of chapter.text) el("p", "", paragraph, bodyEl);
      for (const spec of chapter.pianos) bodyEl.appendChild(miniPiano(spec));
    }
    bodyEl.scrollTop = 0;
    [...navEl.children].forEach((button, i) => {
      if (i === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    prevButton.disabled = index === 0;
    nextButton.disabled = index === CHAPTERS.length - 1;
  }

  CHAPTERS.forEach((chapter, i) => {
    const button = el("button", "", String(i + 1), navEl);
    button.type = "button";
    button.title = chapter.title;
    button.setAttribute("aria-label", "Chapter " + (i + 1) + ": " + chapter.title);
    button.addEventListener("click", () => show(i));
  });
  prevButton.addEventListener("click", () => show(current - 1));
  nextButton.addEventListener("click", () => show(current + 1));
  document.getElementById("learn-open").addEventListener("click", () => {
    dialog.showModal();
    show(current);
  });
  document.getElementById("learn-close").addEventListener("click", () => dialog.close());
  // A click on the backdrop targets the dialog itself.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
})();

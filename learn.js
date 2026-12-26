// "Learn" modal: ten chapters on the circle of fifths, illustrated with small pianos.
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
        "Quintenzirkel is German for circle of fifths: each step clockwise goes up one fifth.",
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
      title: "Using it in Key Finder",
      text: [
        "The small codes on the circle are Camelot numbers, used by DJs. B means major, A means minor.",
        "Keys that mix smoothly share the number (8B and 8A) or are one step apart (8B, 7B, 9B).",
        "At the bottom of the circle the names overlap: F♯ major and G♭ major are the same piano keys.",
        "Now try it: tap a key on the circle to lock it, then play its notes on the piano.",
      ],
      pianos: [scale(6, "major", "F♯ major, also known as G♭ major")],
    },
  ];

  const dialog = document.getElementById("learn");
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
    for (const paragraph of chapter.text) el("p", "", paragraph, bodyEl);
    for (const spec of chapter.pianos) bodyEl.appendChild(miniPiano(spec));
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

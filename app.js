(function () {
  const FIRST_MIDI = 48; // C3
  const LAST_MIDI = 72; // C5
  const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
  const SILENCE_RMS = 0.004;
  const SMOOTHING = 0.035;
  const MIN_SCORE = 0.4;
  const HOLD_MS = 1200;
  const NOTE_SECONDS = 1.2;

  const listenButton = document.getElementById("listen");
  const statusEl = document.getElementById("status");
  const levelEl = document.getElementById("level");
  const keyNameEl = document.getElementById("key-name");
  const notesEl = document.getElementById("scale-notes");
  const confidenceEl = document.getElementById("confidence");
  const pianoEl = document.getElementById("piano");

  const transportEl = document.getElementById("transport");
  const pauseButton = document.getElementById("pause");
  const stopButton = document.getElementById("stop");
  const circleEl = document.getElementById("circle");
  const segments = [];
  let lockRing = null;
  let locked = false;
  const keyEls = [];
  let audio = null;
  let chroma = new Float64Array(12);
  let shown = null;
  let pending = null;
  let pendingSince = 0;
  let heardMs = 0;
  let starting = false;
  let paused = false;
  let synth = null;
  let noteUntil = 0;

  function setListeningUi(on) {
    listenButton.hidden = on;
    transportEl.hidden = !on;
  }

  function setPaused(value) {
    paused = value;
    pending = null;
    pauseButton.setAttribute("aria-pressed", String(value));
    const label = value ? "Resume: detect the key again" : "Pause: keep listening but freeze the key";
    pauseButton.setAttribute("aria-label", label);
    pauseButton.title = label;
    if (audio && !locked) statusEl.textContent = value ? "Paused. The key is frozen." : "Listening.";
  }

  function midiToPc(midi) {
    return ((midi % 12) + 12) % 12;
  }

  function naturalLabel(midi) {
    const pc = midiToPc(midi);
    const letter = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"][pc];
    const octave = Math.floor(midi / 12) - 1;
    return letter === "C" ? letter + octave : letter;
  }

  function playNote(midi) {
    synth = synth || new AudioContext();
    synth.resume();
    const now = synth.currentTime;
    const gain = synth.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + NOTE_SECONDS);
    gain.connect(synth.destination);
    const frequency = 440 * Math.pow(2, (midi - 69) / 12);
    for (const [multiple, level] of [[1, 1], [2, 0.3], [3, 0.1]]) {
      const oscillator = synth.createOscillator();
      const partial = synth.createGain();
      oscillator.frequency.value = frequency * multiple;
      partial.gain.value = level;
      oscillator.connect(partial).connect(gain);
      oscillator.start(now);
      oscillator.stop(now + NOTE_SECONDS);
    }
    // Keeps the tapped note out of key detection; the margin covers the analyser window.
    noteUntil = performance.now() + NOTE_SECONDS * 1000 + 250;
  }

  // Lets the Learn modal play notes through the same synth.
  window.playMidiNote = playNote;

  function makePlayable(el, midi) {
    el.dataset.midi = String(midi);
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    const name = ["C", "C sharp", "D", "D sharp", "E", "F", "F sharp", "G", "G sharp", "A", "A sharp", "B"];
    el.setAttribute("aria-label", name[midiToPc(midi)] + " " + (Math.floor(midi / 12) - 1));
  }

  function playFrom(event) {
    const key = event.target.closest("[data-midi]");
    if (key) playNote(Number(key.dataset.midi));
  }

  function buildPiano() {
    for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
      const pc = midiToPc(midi);
      if (!WHITE_PCS.has(pc)) continue;
      const white = document.createElement("div");
      white.className = "white-key";
      white.dataset.pc = String(pc);
      white.dataset.natural = naturalLabel(midi);
      makePlayable(white, midi);
      const label = document.createElement("span");
      label.className = "key-label";
      label.textContent = white.dataset.natural;
      white.appendChild(label);
      pianoEl.appendChild(white);
      keyEls.push(white);

      const nextPc = (pc + 1) % 12;
      if (WHITE_PCS.has(nextPc) || midi === LAST_MIDI) continue;
      const black = document.createElement("div");
      black.className = "black-key";
      black.dataset.pc = String(nextPc);
      makePlayable(black, midi + 1);
      const blackLabel = document.createElement("span");
      blackLabel.className = "key-label";
      black.appendChild(blackLabel);
      white.appendChild(black);
      keyEls.push(black);
    }
  }

  function renderKeyName(name, tonic, mode) {
    keyNameEl.replaceChildren();
    const match = /^([A-G])([♯♭𝄪𝄫]?) (major|minor)$/u.exec(name || "");
    if (!match) {
      keyNameEl.textContent = name || "—";
      return;
    }
    keyNameEl.append(match[1]);
    if (match[2]) {
      const accidental = document.createElement("span");
      accidental.className = "accidental";
      accidental.textContent = match[2];
      keyNameEl.append(accidental);
    }
    keyNameEl.append(" " + match[3]);
    if (tonic != null) {
      const camelot = document.createElement("span");
      camelot.className = "camelot";
      camelot.textContent = "(" + KeyFinder.camelot(tonic, mode) + ")";
      keyNameEl.append(" ", camelot);
    }
  }

  function showKey(detection) {
    if (!detection) {
      renderKeyName("");
      notesEl.textContent = "";
      markCircle(null);
      confidenceEl.textContent = "";
      pianoEl.setAttribute("aria-label", "Piano keyboard. No scale highlighted yet.");
      for (const el of keyEls) {
        el.classList.remove("in-scale", "tonic");
        const label = el.querySelector(".key-label");
        label.textContent = el.classList.contains("black-key") ? "" : el.dataset.natural;
      }
      return;
    }

    markCircle(detection);
    const byPc = new Map(detection.notes.map((note) => [note.pc, note.label]));
    renderKeyName(detection.name, detection.tonic, detection.mode);
    notesEl.textContent = detection.notes.map((note) => note.label).join("  ·  ");
    const match = Math.round(Math.max(0, detection.score) * 100);
    let detail = match + "% match";
    if (detection.runnerUp && detection.margin < 0.08) {
      detail += "  ·  also close: " + detection.runnerUp.name;
    }
    confidenceEl.textContent = detail;
    pianoEl.setAttribute(
      "aria-label",
      detection.name + " scale. Notes " + detection.notes.map((note) => note.label).join(", ")
    );

    for (const el of keyEls) {
      const pc = Number(el.dataset.pc);
      const inScale = byPc.has(pc);
      el.classList.toggle("in-scale", inScale);
      el.classList.toggle("tonic", inScale && pc === detection.tonic);
      const label = el.querySelector(".key-label");
      if (inScale) label.textContent = byPc.get(pc);
      else label.textContent = el.classList.contains("black-key") ? "" : el.dataset.natural;
    }
  }

  function consider(detection, now) {
    if (locked || detection.score < MIN_SCORE) return;
    if (!shown) {
      if (heardMs < 400) return;
      shown = detection;
      showKey(detection);
      statusEl.textContent = "Listening.";
      return;
    }
    if (detection.tonic === shown.tonic && detection.mode === shown.mode) {
      pending = null;
      shown = detection;
      showKey(detection);
      return;
    }
    const samePending = pending && pending.tonic === detection.tonic && pending.mode === detection.mode;
    if (!samePending) {
      pending = detection;
      pendingSince = now;
      return;
    }
    if (now - pendingSince >= HOLD_MS && detection.margin >= 0.035) {
      shown = detection;
      pending = null;
      showKey(detection);
    }
  }

  function rmsOf(samples) {
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / samples.length);
  }

  function stop() {
    if (!audio) return;
    cancelAnimationFrame(audio.raf);
    audio.stream.getTracks().forEach((track) => track.stop());
    audio.context.close();
    audio = null;
    chroma = new Float64Array(12);
    pending = null;
    heardMs = 0;
    paused = false;
    setPaused(false);
    setListeningUi(false);
    levelEl.style.transform = "scaleX(0)";
    statusEl.textContent = locked
      ? "Stopped. The key stays locked."
      : shown ? "Stopped. The last key is still shown." : "Microphone is off.";
  }

  async function start() {
    if (audio) {
      stop();
      return;
    }
    if (starting) return;
    starting = true;
    statusEl.textContent = "Waiting for microphone permission…";
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: false,
      });
    } catch (error) {
      starting = false;
      statusEl.textContent = "Couldn't use the microphone. Allow access and try again.";
      return;
    }

    const context = new AudioContext();
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 8192;
    analyser.smoothingTimeConstant = 0.82;
    analyser.minDecibels = -100;
    analyser.maxDecibels = -20;
    source.connect(analyser);

    const freqDb = new Float32Array(analyser.frequencyBinCount);
    const timeData = new Float32Array(analyser.fftSize);
    chroma = new Float64Array(12);
    pending = null;
    heardMs = 0;
    if (!locked) {
      shown = null;
      showKey(null);
    }

    audio = { context, stream, analyser, raf: 0 };
    setListeningUi(true);
    statusEl.textContent = locked ? "Listening. The key is locked." : "Listening. Play along on your keyboard.";

    let last = 0;
    const loop = (now) => {
      audio.raf = requestAnimationFrame(loop);
      if (now - last < 100) return;
      const dt = last === 0 ? 100 : now - last;
      last = now;

      analyser.getFloatTimeDomainData(timeData);
      const rms = rmsOf(timeData);
      levelEl.style.transform = "scaleX(" + Math.min(1, rms * 12).toFixed(3) + ")";
      if (paused || now < noteUntil) return;
      if (rms < SILENCE_RMS) {
        if (!shown) statusEl.textContent = "Listening. Waiting for audio.";
        return;
      }

      heardMs += dt;
      analyser.getFloatFrequencyData(freqDb);
      const frame = KeyFinder.chromaFromDecibels(freqDb, context.sampleRate);
      for (let i = 0; i < 12; i++) {
        chroma[i] = chroma[i] * (1 - SMOOTHING) + frame[i] * SMOOTHING;
      }
      consider(KeyFinder.estimateKey(chroma), now);
      if (!shown) statusEl.textContent = "Listening. Hearing audio, finding the key…";
    };
    audio.raf = requestAnimationFrame(loop);
    starting = false;
  }

  function markCircle(detection) {
    lockRing.removeAttribute("d");
    for (const segment of segments) {
      const on = !!detection && segment.tonic === detection.tonic && segment.mode === detection.mode;
      segment.el.classList.toggle("active", on);
      segment.el.classList.toggle("locked", on && locked);
      segment.el.setAttribute("aria-pressed", String(on && locked));
      if (on && locked) lockRing.setAttribute("d", segment.d);
    }
  }

  function toggleLock(tonic, mode) {
    pending = null;
    if (locked && shown.tonic === tonic && shown.mode === mode) {
      locked = false;
      markCircle(shown);
      confidenceEl.textContent = "";
      statusEl.textContent = !audio
        ? "Unlocked. Start listening to detect the key."
        : paused ? "Paused. The key is frozen." : "Listening.";
      // While detecting, let the next frame replace the key without the hold delay.
      if (audio && !paused) shown = null;
      return;
    }
    locked = true;
    shown = {
      tonic: tonic,
      mode: mode,
      score: 1,
      margin: 1,
      name: KeyFinder.keyName(tonic, mode),
      notes: KeyFinder.spellScale(tonic, mode),
      runnerUp: null,
    };
    showKey(shown);
    confidenceEl.textContent = "Locked. Tap the key again to unlock.";
    statusEl.textContent = audio ? "Listening. The key is locked." : "The key is locked.";
  }

  function svg(tag, attributes, parent) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const name in attributes) el.setAttribute(name, attributes[name]);
    parent.appendChild(el);
    return el;
  }

  function point(radius, degrees) {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return [(radius * Math.cos(angle)).toFixed(2), (radius * Math.sin(angle)).toFixed(2)];
  }

  function ringSegment(inner, outer, from, to) {
    return (
      "M" + point(outer, from) + "A" + outer + " " + outer + " 0 0 1 " + point(outer, to) +
      "L" + point(inner, to) + "A" + inner + " " + inner + " 0 0 0 " + point(inner, from) + "Z"
    );
  }

  // Outer ring: major keys clockwise in fifths. Inner ring: their relative minors.
  function buildCircle() {
    const rings = [
      { mode: "major", inner: 66, outer: 99, offset: 0, labelAt: 82 },
      { mode: "minor", inner: 33, outer: 66, offset: 9, labelAt: 50 },
    ];
    for (let step = 0; step < 12; step++) {
      for (const ring of rings) {
        const tonic = (step * 7 + ring.offset) % 12;
        const name = KeyFinder.keyName(tonic, ring.mode);
        const camelot = KeyFinder.camelot(tonic, ring.mode);
        const d = ringSegment(ring.inner, ring.outer, step * 30 - 15, step * 30 + 15);
        const el = svg(
          "g",
          { class: "segment " + ring.mode, role: "button", tabindex: "0", "aria-label": name + ", " + camelot, "aria-pressed": "false" },
          circleEl
        );
        el.style.setProperty("--hue", step * 30);
        svg("path", { d: d }, el);
        const [x, y] = point(ring.labelAt, step * 30);
        // Name with the Camelot code stacked underneath, so they never collide.
        svg("text", { x: x, y: y, dy: -3 }, el).textContent =
          name.split(" ")[0] + (ring.mode === "minor" ? "m" : "");
        svg("text", { x: x, y: y, dy: 6, class: "wheel-code" }, el).textContent = camelot;
        el.addEventListener("click", () => toggleLock(tonic, ring.mode));
        el.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          toggleLock(tonic, ring.mode);
        });
        segments.push({ el: el, d: d, tonic: tonic, mode: ring.mode });
      }
    }
    lockRing = svg("path", { class: "lock-ring" }, circleEl);
  }

  buildPiano();
  buildCircle();
  pianoEl.addEventListener("pointerdown", (event) => {
    if (event.button === 0) playFrom(event);
  });
  // iOS only unlocks audio when the finger lifts.
  pianoEl.addEventListener("pointerup", () => synth && synth.resume());
  pianoEl.addEventListener("keydown", (event) => {
    if ((event.key !== "Enter" && event.key !== " ") || event.repeat) return;
    event.preventDefault();
    playFrom(event);
  });
  listenButton.addEventListener("click", start);
  stopButton.addEventListener("click", stop);
  pauseButton.addEventListener("click", () => {
    setPaused(!paused);
  });

  // Used by the page check to render a known detection without a microphone.
  window.__showDetection = function (tonic, mode, score) {
    const detection = {
      tonic: tonic,
      mode: mode,
      score: score == null ? 0.9 : score,
      margin: 0.2,
      name: KeyFinder.keyName(tonic, mode),
      notes: KeyFinder.spellScale(tonic, mode),
      runnerUp: null,
    };
    showKey(detection);
    return detection;
  };
})();

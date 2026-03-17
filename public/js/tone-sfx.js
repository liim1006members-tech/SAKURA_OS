let toneReady = false;
let polySynth = null;

document.addEventListener('click', async function initTone() {
  if (!toneReady) {
    await Tone.start();
    polySynth = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 6 }).toDestination();
    polySynth.volume.value = -18;
    toneReady = true;
  }
}, { once: false });

function playPop() {
  if (toneReady && polySynth) polySynth.triggerAttackRelease('C5', '0.06');
}
function playBlip() {
  if (toneReady && polySynth) polySynth.triggerAttackRelease('E6', '0.03');
}
function playChord() {
  if (toneReady && polySynth) {
    polySynth.triggerAttackRelease(['C4', 'E4', 'G4'], '0.18');
  }
}
import { Config, InstrumentType } from "../synth/SynthConfig";
import { Note, Pattern } from "../synth/synth";
import { SongDocument } from "./SongDocument";
import { Change } from "./Change";
import { fnf } from "./fnfState";
import { ChangeEnsurePatternExists } from "./changes";

class ChangeFnf extends Change {
    constructor(doc: SongDocument, edit: () => void) {
        super();
        edit();
        doc.notifier.changed();
        this._didSomething();
    }
}


function stepper(start: number, min: number, max: number, step: number): HTMLElement {
    const wrap: HTMLDivElement = document.createElement("div");
    wrap.style.cssText = "display:flex;align-items:center;gap:4px;flex:0 0 auto";
    const mk = (t: string): HTMLButtonElement => { const b: HTMLButtonElement = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "width:26px;padding:2px 0;font-weight:bold"; return b; };
    const minus: HTMLButtonElement = mk("\u2212"), plus: HTMLButtonElement = mk("+");
    const shown: HTMLButtonElement = document.createElement("button");
    shown.type = "button"; shown.title = "Click to type a number";
    shown.style.cssText = "width:52px;padding:2px 0;text-align:center";
    let v: number = start;
    const paint = (): void => { shown.textContent = String(v); };
    const set = (x: number): void => { v = Math.max(min, Math.min(max, Math.round(x))); paint(); };
    minus.onclick = () => set(v - step);
    plus.onclick = () => set(v + step);
    shown.onclick = () => { const r: string | null = window.prompt("Enter a number (" + min + " to " + max + ")", String(v)); if (r != null && r.trim() != "" && !isNaN(Number(r))) set(Number(r)); };
    wrap.append(minus, shown, plus);
    paint();
    Object.defineProperty(wrap, "value", { get: (): number => v, set: (x: number) => set(Number(x)) });
    return wrap;
}

const css: string = `
.fnfx{padding:2px 6px 6px 0;font-size:13px;box-sizing:border-box;width:100%;max-width:100%;max-height:60vh;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
.fnfx *{box-sizing:border-box;max-width:100%}
.fnfx h4{margin:8px 0 3px 0;padding-top:5px;border-top:1px solid rgba(128,128,128,.5);font-size:12px;letter-spacing:.04em;text-transform:uppercase;opacity:.85}
.fnfx h4:first-child{border-top:none;margin-top:2px}
.fnfx .row{display:flex;flex-wrap:wrap;gap:5px;margin:3px 0;align-items:center;min-width:0}
.fnfx .row>*{flex:1 1 0;min-width:0}
.fnfx .row>button{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fnfx button{font:inherit;font-size:13px;color:var(--primary-text,#eee);background:var(--ui-widget-focus,#3f2d66);border:1px solid var(--input-box-outline,#4a3478);border-radius:4px;padding:4px 8px;cursor:pointer;min-width:0}
.fnfx button:hover{filter:brightness(1.25)}
.fnfx button:active{filter:brightness(.9)}
.fnfx .fnfhead{display:flex;align-items:center;justify-content:space-between;margin:0 0 4px 0;padding-bottom:4px;border-bottom:1px solid var(--input-box-outline,#4a3478)}
.fnfx .fnfhead b{font-size:14px;letter-spacing:.04em}
.fnfx #xclose{width:28px;height:28px;padding:0;font-size:18px;line-height:1;flex:0 0 auto}
.fnfx select{width:100%;min-width:0;background:var(--ui-widget-focus,#3f2d66);color:var(--primary-text,#eee);border:1px solid var(--input-box-outline,#4a3478);border-radius:4px;padding:2px 4px}
.fnfx select option{background:var(--ui-widget-background,#241a3a);color:var(--primary-text,#eee)}
.fnfx .row>label{flex:0 0 auto;white-space:nowrap}
.fnfx .row>.selectContainer{flex:1 1 0;min-width:0}
.fnfx .row input[type=number]{flex:0 0 56px;width:56px}
.fnfx .msg{margin-top:5px;min-height:1.2em;opacity:.8;font-size:12px}
.fnfx button.on{outline:2px solid #2fa8ff}
`;

export function createExtraTools(doc: SongDocument): HTMLElement {
    const style: HTMLStyleElement = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    const head: HTMLButtonElement = document.createElement("button");
    head.type = "button";
    head.textContent = "Extra tools \u25B8";
    const body: HTMLDivElement = document.createElement("div");
    body.className = "fnfx";
    body.innerHTML = `
    <div class="fnfhead"><b>Extra tools</b><button id="xclose" type="button" title="Close" aria-label="Close">\u00D7</button></div>
    <h4>Selection</h4>
    <div class="row"><button id="xsel">Select notes</button></div>
    <div class="row"><button id="xall">Select all</button><button id="xnone">Deselect all</button></div>
    <div class="msg" id="xcount">0 notes selected</div>

    <h4>Spam</h4>
    <div class="row"><label>Style</label><div class="selectContainer"><select id="xstyle"><option value="split">Spamify melody</option><option value="jack">Jackhammer</option><option value="trill">Trill</option><option value="stairs">Stairs</option><option value="random">Random chaos</option></select></div></div>
    <div class="row"><label>Per beat</label><div class="selectContainer"><select id="xrate"><option>4</option><option>6</option><option selected>8</option><option>12</option><option>16</option><option>32</option><option>64</option><option>192</option></select></div></div>
    <div class="row"><label>Base note</label><div class="selectContainer"><select id="xbase"></select></div></div>
    <div class="row"><button id="xgen">Generate spam</button></div>
    <div class="msg">Uses the selected notes, or the whole bar if none are selected.</div>

    <h4>Boyfriend voice</h4>
    <div class="row"><div class="selectContainer"><select id="xvoice"><option value="bf chromatic">BF chromatic</option><option value="chromatic longname">Longname</option><option value="chromatic orgeyt">OrgeYT</option><option value="chromatic cedric">Cedric</option><option value="chromatic fresh">Fresh BF</option><option value="chromatic bambi">Bambi</option><option value="chromatic bandu">Bandu</option><option value="chromatic hello">Hello Penguin</option><option value="chromatic burger">Burger</option><option value="chromatic redmungus">Red Mungus</option><option value="chromatic shaggy">Shaggy</option></select></div><button id="xbf">Use voice</button></div>
    <div class="row"><div class="selectContainer"><select id="xlayer"><option value="down">Octave down</option><option value="up">Octave up</option><option value="alt">Every other note</option><option value="clear">Remove layers</option></select></div><button id="xlayerbtn">Octave layer</button></div>

    <h4>Vowel slide</h4>
    <div class="row"><label>Slide</label><span id="xamt"></span><label>semitones</label></div>
    <div class="row" title="Freehand steps are 1/192 of a beat. 3 = 1/64 beat."><label>Length</label><span id="xlen"></span><label>steps</label></div>
    <div class="row"><button id="xslide">Apply slide</button><button id="xunslide">Remove</button></div>
    <div class="msg">Applies to selected notes. Each note starts on the slide target, then slides back to its normal pitch.</div>
    <div class="msg" id="xmsg"></div>`;
    const amtOld: HTMLElement = body.querySelector("#xamt") as HTMLElement;
    const amtNew: HTMLElement = stepper(-3, -48, 48, 1); amtNew.id = "xamt"; amtOld.replaceWith(amtNew);
    const lenOld: HTMLElement = body.querySelector("#xlen") as HTMLElement;
    const lenNew: HTMLElement = stepper(3, 1, 96, 1); lenNew.id = "xlen"; lenOld.replaceWith(lenNew);
    body.style.cssText = "display:none;position:fixed;top:56px;right:16px;width:290px;max-height:calc(100vh - 72px);overflow-y:auto;overflow-x:hidden;z-index:1000;background:var(--ui-widget-background,#241a3a);color:var(--primary-text,#eee);border:2px solid var(--ui-widget-focus,#3f2d66);border-radius:8px;padding:8px;box-shadow:0 6px 24px rgba(0,0,0,.5);box-sizing:border-box";
    document.body.appendChild(body);
    head.onclick = () => { const open: boolean = body.style.display == "none"; body.style.display = open ? "block" : "none"; head.textContent = "Extra tools " + (open ? "\u25B4" : "\u25BE"); };
    body.addEventListener("keydown", e => e.stopPropagation());
    const closePanel = (): void => { body.style.display = "none"; head.textContent = "Extra tools \u25BE"; };
    for (const ev of ["mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchend", "click", "wheel"]) body.addEventListener(ev, (e: Event) => e.stopPropagation());
    const el = (id: string): any => body.querySelector("#" + id);
    el("xclose").onclick = () => closePanel();
    const say = (t: string): void => { el("xmsg").textContent = t; };
    const names: string[] = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    for (let p: number = 36; p <= 66; p++) el("xbase").add(new Option(names[p % 12] + Math.floor(p / 12), String(p), p == 48, p == 48));
    const isDrums = (): boolean => doc.channel >= doc.song.pitchChannelCount;
    const pattern = (): Pattern | null => doc.song.getPattern(doc.channel, doc.bar);
    const picked = (): Note[] => { const p: Pattern | null = pattern(); return p == null ? [] : p.notes.filter((n: Note) => fnf.notes.has(n)); };
    const updateCount = (): void => { el("xcount").textContent = picked().length + " notes selected"; };
    fnf.onChange = updateCount;
    const refreshSel = (): void => { el("xsel").textContent = fnf.select ? "Selecting... click notes" : "Select notes"; el("xsel").classList.toggle("on", fnf.select); fnf.refresh(); updateCount(); };
    el("xsel").onclick = () => { fnf.select = !fnf.select; refreshSel(); };
    el("xnone").onclick = () => { fnf.notes.clear(); refreshSel(); };
    el("xall").onclick = () => { const p: Pattern | null = pattern(); if (p == null) return; p.notes.forEach((n: Note) => fnf.notes.add(n)); refreshSel(); };

    const needPitch = (): boolean => { if (isDrums()) { say("Pick a pitch channel first."); return false; } return true; };
    const size = (n: Note): number => n.pins[0].size;
    const mk = (src: Note | null, pitches: number[], a: number, b: number): Note => { const n: Note = new Note(pitches[0], a, b, src ? size(src) : Config.noteSizeMax, false); n.pitches = pitches.slice(); return n; };
    const stairs: number[] = [0, 3, 5, 7, 10, 7, 5, 3];
    const offsetFor = (st: string, i: number): number => st == "jack" ? 0 : st == "trill" ? (i % 2) * 5 : st == "stairs" ? stairs[i % 8] : stairs[(Math.random() * 5) | 0];

    el("xgen").onclick = () => {
        if (!needPitch()) return;
        const st: string = el("xstyle").value;
        const step: number = Config.partsPerBeat / Number(el("xrate").value);
        const sel: Note[] = picked();
        const old: Pattern | null = pattern();
        let created: Note[] = [];
        let total: number = 0;
        if (sel.length > 0 || (st == "split" && old != null)) {
            const targets: Note[] = sel.length > 0 ? sel : old!.notes.slice();
            if (targets.length == 0) return say("This bar is empty. Draw a melody or pick another style.");
            for (const n of targets) {
                for (let t: number = n.start, i: number = 0; t < n.end; t += step, i++) {
                    const off: number = st == "split" ? 0 : offsetFor(st, i);
                    created.push(mk(n, n.pitches.map((p: number) => p + off), t, Math.min(n.end, t + step)));
                }
            }
            doc.record(new ChangeFnf(doc, () => {
                const p: Pattern = pattern()!;
                p.notes = p.notes.filter((n: Note) => targets.indexOf(n) == -1).concat(created).sort((a: Note, b: Note) => a.start - b.start);
                if (sel.length > 0) { sel.forEach((n: Note) => fnf.notes.delete(n)); created.forEach((n: Note) => fnf.notes.add(n)); }
            }));
            total = created.length;
        } else {
            if (st == "split") return say("This bar is empty. Draw a melody or pick another style.");
            const base: number = Number(el("xbase").value) - Config.keys[doc.song.key].basePitch % 12;
            const end: number = doc.song.beatsPerBar * Config.partsPerBeat;
            for (let t: number = 0, i: number = 0; t < end; t += step, i++) created.push(mk(null, [base + offsetFor(st, i)], t, Math.min(end, t + step)));
            doc.record(new ChangeFnf(doc, () => {
                new ChangeEnsurePatternExists(doc, doc.channel, doc.bar);
                pattern()!.notes = created;
            }));
            total = created.length;
        }
        updateCount();
        say(total + " notes made. Ctrl+Z undoes it.");
    };

    el("xbf").onclick = () => {
        if (!needPitch()) return;
        doc.record(new ChangeFnf(doc, () => {
            const ins = doc.song.channels[doc.channel].instruments[doc.getCurrentInstrument()];
            ins.setTypeAndReset(InstrumentType.chip, false, false);
            ins.chipWave = Config.chipWaves.dictionary[el("xvoice").value].index;
            ins.chord = Config.chords.dictionary["simultaneous"].index;
        }));
        say(el("xvoice").options[el("xvoice").selectedIndex].text + " voice on. Write notes from C3 to F#5.");
    };

    el("xlayerbtn").onclick = () => {
        if (!needPitch()) return;
        const p: Pattern | null = pattern();
        if (p == null || p.notes.length == 0) return say("This bar has no notes yet.");
        const mode: string = el("xlayer").value;
        const s = doc.selection;
        const chosen: Note[] = picked();
        const inRange = (n: Note): boolean => chosen.length > 0 ? chosen.indexOf(n) != -1 : (!s.patternSelectionActive || (n.start >= s.patternSelectionStart && n.start < s.patternSelectionEnd));
        let count: number = 0;
        doc.record(new ChangeFnf(doc, () => {
            p.notes.forEach((n: Note, i: number) => {
                if (!inRange(n)) return;
                if (mode == "clear") { if (n.pitches.length > 1) { n.pitches.length = 1; count++; } return; }
                if (mode == "alt" && i % 2 == 0) return;
                const q: number = n.pitches[0] + (mode == "up" ? 12 : -12);
                if (q < 0 || q > Config.maxPitch || n.pitches.indexOf(q) != -1 || n.pitches.length >= 4) return;
                n.pitches.push(q);
                count++;
            });
        }));
        say(count + " notes changed. Ctrl+Z undoes it.");
    };

    const slideNotes = (remove: boolean): void => {
        if (!needPitch()) return;
        const chosen: Note[] = picked();
        if (chosen.length == 0) return say("Press Select notes, then click the notes you want.");
        const x: number = Math.max(-48, Math.min(48, Math.round(Number(el("xamt").value) || 0)));
        const jump: number = Math.max(1, Math.min(96, Math.round(Number(el("xlen").value) || 3)));
        let count: number = 0;
        doc.record(new ChangeFnf(doc, () => {
            doc.song.rhythm = Config.rhythms.findIndex(r => r.name == "freehand");
            for (const n of chosen) {
                const sz: number = size(n);
                const len: number = n.end - n.start;
                // undo any earlier slide first: the last pin holds the total shift of the note's pitch
                const sh: number = n.pins[n.pins.length - 1].interval;
                if (sh != 0) n.pitches = n.pitches.map((p: number) => p + sh);
                n.pins = [{ interval: 0, time: 0, size: sz }, { interval: 0, time: len, size: sz }];
                if (remove) { count++; continue; }
                if (len < 2 || x == 0) continue;
                const lo: number = Math.min(...n.pitches) + Math.min(0, x), hi: number = Math.max(...n.pitches) + Math.max(0, x);
                if (lo < 0 || hi > Config.maxPitch) continue;
                // start on the slide target, then slide back down to the normal pitch
                n.pitches = n.pitches.map((p: number) => p + x);
                if (len >= jump + 1) n.pins = [{ interval: 0, time: 0, size: sz }, { interval: -x, time: jump, size: sz }, { interval: -x, time: len, size: sz }];
                else n.pins = [{ interval: 0, time: 0, size: sz }, { interval: -x, time: len, size: sz }];
                count++;
            }
        }));
        say(count + " notes changed. Rhythm set to freehand. Ctrl+Z undoes it.");
    };
    el("xslide").onclick = () => slideNotes(false);
    el("xunslide").onclick = () => slideNotes(true);
    return head;
}

import { Note } from "../synth/synth";

export const fnf: { select: boolean; notes: Set<Note>; refresh: () => void; onChange: () => void } = {
    select: false,
    notes: new Set<Note>(),
    refresh: () => { },
    onChange: () => { },
};

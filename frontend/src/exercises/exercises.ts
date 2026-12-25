import { chromaticEntryFor } from '../data/notes';

export type ExerciseId =
  | 'every-string'
  | 'whole-neck'
  | 'call-number'
  | 'climb-key'
  | 'stay-put'
  | 'six-two-five-one'
  | 'walk-triad'
  | 'change-one-note'
  | 'three-ways'
  | 'any-note'
  | 'top-down'
  | 'cycle'
  | 'name-chord-note'
  | 'walk-seventh'
  | 'climb-sevenths'
  | 'approach-chord'
  | 'approach-roots'
  | 'walking-line'
  | 'hear-find'
  | 'hear-triad';

export interface Exercise {
  id: ExerciseId;
  name: string;
  howTo: string;
  /** What the note picker chooses. Null when the exercise picks its own chords. */
  pickerLabel: string | null;
  /** Different ways to run the exercise, picked by index. */
  variants?: string[];
  /** The app plays the notes, and the player finds them by ear. */
  isEar?: boolean;
  micNote: string;
  source: { text: string; site: string; url: string } | null;
}

const SHAPE_MIC_NOTE =
  "The mic checks each note and the order. It can't see which strings or fingers you use, so check your hand against the guide.";
const ORDER_MIC_NOTE = 'The mic checks each note, its octave and the order. Pluck every note.';
const APPROACH_MIC_NOTE =
  'The mic checks each note, its octave and the order. Pluck both notes at first. If you slide into the root, the mic may miss it.';
const TIMING_MIC_NOTE =
  'The mic checks each note, its octave and the order, but not your timing.';

export const EXERCISES: Exercise[] = [
  {
    id: 'every-string',
    name: 'One Note, Every String',
    howTo:
      'Play the note once on each string, from the E string up to the G string, saying its name each time. Then hide the guide and do it from memory.',
    pickerLabel: 'Note',
    micNote:
      "The mic hears the pitch, not the string. When two strings share a pitch, it can't tell which one you used.",
    source: {
      text: "The first item in Damian Erskine's fretboard checklist for bass players.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=46350',
    },
  },
  {
    id: 'whole-neck',
    name: 'One Triad, Whole Neck',
    howTo:
      'Play every root, 3rd and 5th in one hand position, from lowest to highest. Then move up four frets and repeat, until you reach fret 15.',
    pickerLabel: 'Root',
    variants: ['Major', 'Minor'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Based on Kevin Guin's triad tracing exercise.",
      site: 'Bass Musician Magazine',
      url: 'https://bassmusicianmagazine.com/2020/11/triadic-mastery-supercharge-your-bass-playing-for-life/amp',
    },
  },
  {
    id: 'call-number',
    name: 'Call the Number',
    howTo:
      'Each number is a step of the major scale, which is how the Nashville number system names chords. Play the note for each number, in any octave. The last three calls are always a 2-5-1.',
    pickerLabel: 'Key',
    micNote: 'Any octave counts, so you can answer anywhere on the neck.',
    source: {
      text: "Adapted from Mark J. Smith's chords by number lesson.",
      site: 'TalkingBass',
      url: 'https://www.talkingbass.net/chords-by-number/',
    },
  },
  {
    id: 'climb-key',
    name: 'Climb the Key',
    howTo:
      'Play the triad on each step of the major scale, going up and then back down. The 1, 4 and 5 are major, the 2, 3 and 6 are minor, and the 7 is diminished.',
    pickerLabel: 'Key',
    variants: ['Up, then down', 'Alternate up and down'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Based on Mark J. Smith's major key arpeggio exercise.",
      site: 'TalkingBass',
      url: 'https://www.talkingbass.net/awesome-music-theory-bass/',
    },
  },
  {
    id: 'stay-put',
    name: 'Change Chords, Stay Put',
    howTo:
      'Follow the chords by moving to the nearest notes, without moving your hand along the neck. Some triads start on their 3rd or 5th to make that work.',
    pickerLabel: 'Key',
    variants: ['1-4-5-1', '1-6-2-5-1'],
    micNote: SHAPE_MIC_NOTE,
    source: {
      text: "Based on Damian Erskine's one-position workout, which uses four-note chords.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=26413',
    },
  },
  {
    id: 'six-two-five-one',
    name: '6-2-5-1 in Every Key',
    howTo:
      'Play the four roots first, in any octave. Then play the full triads. When you finish, move on to the next key.',
    pickerLabel: 'Key',
    micNote: 'The mic checks each note. Any octave counts for the roots, but the triads need the exact octave.',
    source: {
      text: "Based on Ryan Madora's circle of fourths lesson.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=111287',
    },
  },
  {
    id: 'walk-triad',
    name: 'Walk the Triad',
    howTo:
      'Play the root, 3rd, 5th and octave, then come back down. Do it in major, then in minor, where only the 3rd changes.',
    pickerLabel: 'Root',
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "The shape to learn first in Ryan Madora's triad lesson.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=112532',
    },
  },
  {
    id: 'change-one-note',
    name: 'Change One Note',
    howTo:
      'Start with a major triad. Lower the 3rd by one fret to make it minor, then lower the 5th by one fret to make it diminished. Then undo each change.',
    pickerLabel: 'Root',
    micNote: ORDER_MIC_NOTE,
    source: null,
  },
  {
    id: 'three-ways',
    name: 'Three Ways From One Root',
    howTo:
      'Play the same major triad starting with your index, middle and then little finger. Then play the minor triad starting with your index and little finger.',
    pickerLabel: 'Root',
    micNote: SHAPE_MIC_NOTE,
    source: {
      text: "Based on Mark J. Smith's three fingerings for each triad.",
      site: 'TalkingBass',
      url: 'https://www.talkingbass.net/awesome-music-theory-bass/',
    },
  },
  {
    id: 'any-note',
    name: 'Start on Any Note',
    howTo:
      'Play the triad from its root, then from its 3rd, then from its 5th. The last two are called inversions. Go up and back down each time.',
    pickerLabel: 'Root',
    variants: ['Major', 'Minor'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Inspired by Rich Brown's triad inversion lesson.",
      site: 'No Treble',
      url: 'https://www.notreble.com/buzz/2021/05/19/the-beauty-in-the-bassics-triads-part-2/',
    },
  },
  {
    id: 'top-down',
    name: 'Top-Down Triads',
    howTo:
      'Play each triad in the key from the top: octave, 5th, 3rd, 5th. Go up through the chords, land on the 1, then come back down.',
    pickerLabel: 'Key',
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Ryan Madora's descending triad exercise.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=112532',
    },
  },
  {
    id: 'cycle',
    name: 'Around the Cycle',
    howTo:
      'Play the same type of triad from twelve roots, each a 4th above the last. Many chord progressions move this way. Do a round in major, then one in minor.',
    pickerLabel: 'Start on',
    variants: ['Major', 'Minor'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Based on Ariane Cap's exercise of taking triads through every key.",
      site: 'No Treble',
      url: 'https://www.notreble.com/buzz/2016/07/18/talking-technique-talking-triads/',
    },
  },
  {
    id: 'name-chord-note',
    name: 'Name That Chord Note',
    howTo:
      'The app names a chord and one of its notes. Play that note in any octave. Hide the guide to work it out yourself.',
    pickerLabel: null,
    micNote: 'Any octave counts, so you can answer anywhere on the neck.',
    source: null,
  },
  {
    id: 'walk-seventh',
    name: 'Walk the 7th Chord',
    howTo:
      'A 7th chord is a triad with one more note on top. Play four types from the same root, up and back down. Only one note changes each time. For C, a chord chart writes them Cmaj7, C7, Cm7 and Cm7b5.',
    pickerLabel: 'Root',
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Based on TalkingBass's 7th chord guide.",
      site: 'TalkingBass',
      url: 'https://www.talkingbass.net/seventh-chord-arpeggios-for-bass-the-ultimate-guide/',
    },
  },
  {
    id: 'climb-sevenths',
    name: '7th Chords in the Key',
    howTo:
      'Play the 7th chord on each step of the major scale, going up and then back down. The 1 and 4 are major 7, the 2, 3 and 6 are minor 7, the 5 is a plain 7, and the 7 is minor 7 flat 5.',
    pickerLabel: 'Key',
    variants: ['Up, then down', 'Alternate up and down'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Based on Donovan Stokes's lesson, which goes from triads in a key to 7th chords.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=26172',
    },
  },
  {
    id: 'approach-chord',
    name: 'Approach Every Chord Note',
    howTo:
      'Lead into each note of a 7 chord from just outside it, going up the chord and back down. From below is always one fret. From above uses the next note of the scale.',
    pickerLabel: 'Root',
    variants: ['From below', 'From above', 'From both sides'],
    micNote: ORDER_MIC_NOTE,
    source: {
      text: "Victor Brodén's approach note exercise.",
      site: 'Premier Guitar',
      url: 'https://www.premierguitar.com/articles/24996-on-bass-its-all-in-the-approach',
    },
  },
  {
    id: 'approach-roots',
    name: 'Lead Into the Root',
    howTo:
      'Follow a 1-6-2-5-1. Before each chord, play the note one fret away from its root, then play the triad. The clash resolves as soon as you land on the root.',
    pickerLabel: 'Key',
    variants: ['From one fret below', 'From one fret above'],
    micNote: APPROACH_MIC_NOTE,
    source: {
      text: "Puts Victor Brodén's approach notes into a chord progression.",
      site: 'Premier Guitar',
      url: 'https://www.premierguitar.com/articles/24996-on-bass-its-all-in-the-approach',
    },
  },
  {
    id: 'walking-line',
    name: 'Walk Through the Changes',
    howTo:
      'Play four even notes per chord: the root, two more chord notes, then a note one fret away from the next root. The line climbs through one chord and comes down through the next. Try it with the beat at the bottom of the page.',
    pickerLabel: 'Key',
    variants: ['2-5-1', '1-6-2-5'],
    micNote: TIMING_MIC_NOTE,
    source: {
      text: "Uses the roots, fifths and approach notes from Ryan Madora's walking line lesson.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=93395',
    },
  },
  {
    id: 'hear-find',
    isEar: true,
    name: 'Hear It, Find It',
    howTo:
      "You'll hear the root, then a mystery note from the major scale. Find the second note. The guide shows the scale shape, but not the answer.",
    pickerLabel: 'Key',
    micNote: "The mic stops listening while a sound plays, so it doesn't hear the app.",
    source: {
      text: "Adapted from Adam Nitti's randomized interval practice, where you sing the note first.",
      site: 'Bass Musician Magazine',
      url: 'https://bassmusicianmagazine.com/2008/08/the-importance-of-ear-training-part-2-putting-it-into-practice/amp',
    },
  },
  {
    id: 'hear-triad',
    name: 'Major or Minor?',
    howTo:
      "You'll hear a triad, one note at a time. Play it back in the same order. The first four are major or minor, then diminished joins in.",
    pickerLabel: 'Root',
    isEar: true,
    micNote: "The mic stops listening while a sound plays, so it doesn't hear the app.",
    source: {
      text: "Adapted from Anthony Tidd's chord recognition practice.",
      site: 'Premier Guitar',
      url: 'https://www.premierguitar.com/pro-advice/the-root-of-it-all/where-chords-want-to-go',
    },
  },
];

export const EXERCISE_GROUPS: { name: string; ids: ExerciseId[] }[] = [
  { name: 'Know the neck', ids: ['every-string', 'whole-neck'] },
  { name: 'Train your ear', ids: ['hear-find', 'hear-triad'] },
  { name: 'Work with numbers', ids: ['call-number', 'climb-key', 'stay-put', 'six-two-five-one'] },
  {
    name: 'Drill triads',
    ids: [
      'walk-triad',
      'change-one-note',
      'three-ways',
      'any-note',
      'top-down',
      'cycle',
      'name-chord-note',
    ],
  },
  {
    name: '7th chords and bass lines',
    ids: ['walk-seventh', 'climb-sevenths', 'approach-chord', 'approach-roots', 'walking-line'],
  },
];

export function exerciseById(id: ExerciseId): Exercise {
  return EXERCISES.find((exercise) => exercise.id === id)!;
}

/** Note name without an octave, e.g. "C" or "C#/Db" */
export function noteName(midi: number): string {
  return chromaticEntryFor(midi).display.replaceAll(' ', '');
}

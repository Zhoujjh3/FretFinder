import { chromaticEntryFor } from '../data/notes';
import type { GlossaryTerm } from './glossary';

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
  /** Why it's worth practising */
  point: string;
  howTo: string;
  /** Words to define for someone new to theory */
  terms: GlossaryTerm[];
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
    point:
      'Most notes sit in several places on the neck. Knowing where a note is on every string means you can find it from wherever your hand already is, instead of sliding back to the one spot you know.',
    howTo:
      'Play the note once on each string, from the E string up to the G string, saying its name each time. Then hide the guide and do it from memory.',
    terms: ['octave'],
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
    point:
      "A chord isn't one shape in one place. Its three notes repeat all over the neck, and this shows you every one. Once you can see them, you can play a chord without moving far.",
    howTo:
      'Play every root, 3rd and 5th in one hand position, from lowest to highest. Then move up four frets and repeat, until you reach fret 15.',
    terms: ['triad', 'root', 'third', 'fifth', 'handPosition'],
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
    point:
      'Musicians often call chords by number, especially in church bands and Nashville studios. If you know where each number sits, you can follow along in any key.',
    howTo:
      'Each number is a step of the major scale, which is how the Nashville number system names chords. Play the note for each number, in any octave. The last three calls are always a 2-5-1.',
    terms: ['key', 'majorScale', 'nashville', 'twoFiveOne'],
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
    point:
      'Every major key comes with the same seven chords in the same order: major, minor, minor, major, major, minor, diminished. Climbing through them teaches you which chords belong together, so you can guess what comes next in a song.',
    howTo:
      'Play the triad on each step of the major scale, going up and then back down.',
    terms: ['triad', 'majorScale', 'chordNumber', 'majorMinor', 'diminished'],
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
    point:
      'Beginners often jump to a new spot for each root. Here you use whichever chord note is closest, which sounds smoother and is easier to keep in time.',
    howTo:
      'Follow the chords by moving to the nearest notes, without moving your hand along the neck. Some triads start on their 3rd or 5th to make that work.',
    terms: ['handPosition', 'chordNumber', 'progression', 'inversion'],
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
    point:
      "This is one of the most common endings in gospel and jazz. Each root is a 4th above the last, so your hand makes the same kind of move every time. Learn it in all twelve keys and you'll recognise it everywhere.",
    howTo:
      'Play the four roots first, in any octave. Then play the full triads. When you finish, move on to the next key.',
    terms: ['twoFiveOne', 'chordNumber', 'fourth', 'triad'],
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
    point:
      'This is the basic shape behind most bass lines. Playing major and then minor from the same root lets you see, and hear, how much one note changes a chord.',
    howTo:
      'Play the root, 3rd, 5th and octave, then come back down. Do it in major, then in minor, where only the 3rd changes.',
    terms: ['triad', 'root', 'third', 'fifth', 'octave', 'majorMinor'],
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
    point:
      "Major, minor and diminished can feel like three shapes to memorise. They're really one shape with a note or two moved down a fret. Listen to how the mood changes each time.",
    howTo:
      'Start with a major triad. Lower the 3rd by one fret to make it minor, then lower the 5th by one fret to make it diminished. Then undo each change.',
    terms: ['triad', 'majorMinor', 'diminished', 'flat'],
    pickerLabel: 'Root',
    micNote: ORDER_MIC_NOTE,
    source: null,
  },
  {
    id: 'three-ways',
    name: 'Three Ways From One Root',
    point:
      'The finger you start on decides which way your hand reaches. Start with your index and the chord runs up the neck. Start with your little finger and it runs back down. Knowing each way lets you play a chord from wherever you happen to land.',
    howTo:
      'Play the same major triad starting with your index, middle and then little finger. Then play the minor triad starting with your index and little finger.',
    terms: ['triad', 'root', 'majorMinor', 'handPosition'],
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
    point:
      "Bass lines don't always start a chord on its root. Starting on the 3rd or 5th can join two chords more smoothly, and it helps you spot the chord inside a line.",
    howTo:
      'Play the triad from its root, then from its 3rd, then from its 5th. The last two are called inversions. Go up and back down each time.',
    terms: ['triad', 'inversion', 'root', 'third', 'fifth'],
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
    point:
      'Most people practise chords from the bottom up, so coming down feels awkward. This evens that out and gets you ready for fills that start high and fall back to the groove.',
    howTo:
      'Play each triad in the key from the top: octave, 5th, 3rd, 5th. Go up through the chords, land on the 1, then come back down.',
    terms: ['triad', 'octave', 'chordNumber', 'key'],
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
    point:
      'This gets one chord shape into your hands from all twelve roots. It uses the cycle of 4ths instead of going up fret by fret, because songs often move from chord to chord by a 4th.',
    howTo:
      'Play the same type of triad from twelve roots, each a 4th above the last. Do a round in major, then one in minor.',
    terms: ['fourth', 'root', 'triad', 'majorMinor'],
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
    point:
      `In a song you don't have time to count up from the root. This drills recall, until "the 3rd of E minor" makes you think G straight away.`,
    howTo:
      'The app names a chord and one of its notes. Play that note in any octave. Hide the guide to work it out yourself.',
    terms: ['root', 'third', 'fifth', 'majorMinor', 'diminished'],
    pickerLabel: null,
    micNote: 'Any octave counts, so you can answer anywhere on the neck.',
    source: null,
  },
  {
    id: 'walk-seventh',
    name: 'Walk the 7th Chord',
    point:
      "7th chords are the sound of gospel, jazz and R&B. Playing the four main types from one root shows that they're small changes to a shape you already know.",
    howTo:
      'Play four types of 7th chord from the same root, up and back down. Only one note changes each time.',
    terms: ['seventh', 'seventhTypes', 'triad', 'flat'],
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
    point:
      'This is Climb the Key with the richer chords. It shows which type of 7th chord goes on each number, so when someone calls a 2 or a 5 you know which notes will fit.',
    howTo:
      'Play the 7th chord on each step of the major scale, going up and then back down. The 1 and 4 are major 7, the 2, 3 and 6 are minor 7, the 5 is a plain 7, and the 7 is minor 7 flat 5.',
    terms: ['seventh', 'seventhTypes', 'chordNumber', 'majorScale'],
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
    point:
      'Notes from outside the chord can sound great if they lead somewhere. This teaches you to reach every chord note from right beside it, which is where a lot of gospel and jazz lines get their movement.',
    howTo:
      'Lead into each note of a 7 chord from just outside it, going up the chord and back down. From below is always one fret. From above uses the next note of the scale.',
    terms: ['approach', 'resolve', 'seventh', 'root', 'third', 'fifth'],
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
    point:
      'This puts approach notes into a real progression. Leading into each root tells the listener that the chord is about to change, and makes the change feel stronger.',
    howTo:
      'Follow a 1-6-2-5-1. Before each chord, play the note one fret away from its root, then play the triad. The clash resolves as soon as you land on the root.',
    terms: ['approach', 'resolve', 'progression', 'chordNumber', 'twoFiveOne'],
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
    point:
      "This brings the other drills together: chord notes to outline each chord, and an approach note to pull you into the next one. It's a simple formula that already sounds like a real bass line.",
    howTo:
      'Play four even notes per chord: the root, two more chord notes, then a note one fret away from the next root. The line climbs through one chord and comes down through the next. Try it with the beat at the bottom of the page.',
    terms: ['walkingLine', 'approach', 'progression', 'twoFiveOne', 'seventh'],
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
    point:
      "Playing by ear starts with hearing how far a note is from home. Each number has its own feel against the root, and with practice you'll recognise it before you find it.",
    howTo:
      "You'll hear the root, then a mystery note from the major scale. Find the second note. The guide shows the scale shape, but not the answer.",
    terms: ['root', 'key', 'majorScale'],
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
    point:
      'When you play along with a song, the first thing to work out is whether a chord is major or minor. This trains you to hear that from the 3rd, then adds the tenser sound of diminished.',
    howTo:
      "You'll hear a triad, one note at a time. Play it back in the same order. The first four are major or minor, then diminished joins in.",
    terms: ['triad', 'majorMinor', 'diminished', 'third', 'flat'],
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

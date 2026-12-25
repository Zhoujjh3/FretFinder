/** Plain definitions of the theory words the exercises use. */
export const GLOSSARY = {
  approach: {
    term: 'Approach note',
    meaning: 'A note just outside the chord, played right before a chord note to lead into it.',
  },
  chordNumber: {
    term: 'Chord number',
    meaning:
      'The chord built on that step of the major scale. In C, the 4 chord is F major, because F is the fourth note of the C scale.',
  },
  diminished: {
    term: 'Diminished',
    meaning: 'A minor triad with its 5th lowered one fret as well. It sounds tense and unsettled.',
  },
  fifth: {
    term: '5th',
    meaning:
      'The fifth note of the scale, counting the root as 1. It is usually 7 frets above the root: one string up and two frets higher. It makes a chord sound solid.',
  },
  flat: {
    term: 'b (flat)',
    meaning: 'One fret lower. A b3 is the major 3rd moved down one fret.',
  },
  fourth: {
    term: '4th',
    meaning:
      'The distance from note 1 to note 4 of the major scale, which is 5 frets. On a bass, a 4th up is the same fret on the next string up.',
  },
  handPosition: {
    term: 'Hand position',
    meaning: 'The four frets or so that your hand covers without moving along the neck.',
  },
  inversion: {
    term: 'Inversion',
    meaning: 'A chord with its 3rd or 5th at the bottom instead of its root. The notes are the same.',
  },
  key: {
    term: 'Key',
    meaning:
      'The home note of a song, plus the scale that goes with it. A song in C major mostly uses C D E F G A B and feels finished when it lands on C.',
  },
  majorMinor: {
    term: 'Major and minor',
    meaning:
      'The two most common kinds of chord. Major usually sounds bright and minor sounds darker. The difference is the 3rd: 4 frets above the root in major, 3 in minor.',
  },
  majorScale: {
    term: 'Major scale',
    meaning:
      'The "do re mi" scale. It has seven notes, numbered 1 to 7, and then starts again an octave higher.',
  },
  nashville: {
    term: 'Nashville number system',
    meaning:
      'Writing chords as numbers instead of names, so one chart works in every key. If the singer changes key, the numbers stay the same.',
  },
  octave: {
    term: 'Octave',
    meaning:
      'The same note, higher or lower. One octave up is 12 frets higher, or two strings up and two frets higher.',
  },
  progression: {
    term: 'Chord progression',
    meaning: 'The order of the chords in a song, often written as numbers, such as 1-4-5-1.',
  },
  resolve: {
    term: 'Resolve',
    meaning: 'To move from a note that sounds tense to one that sounds settled.',
  },
  root: {
    term: 'Root',
    meaning: 'The note a chord is named after. The root of C major is C. Bass players land on it most.',
  },
  seventh: {
    term: '7th chord',
    meaning:
      'A triad with one more note stacked on top, called the 7th. It sounds richer than a triad. Gospel, jazz and R&B are full of them.',
  },
  seventhTypes: {
    term: 'Cmaj7, C7, Cm7, Cm7b5',
    meaning:
      'Cmaj7 is a major triad with a 7th one fret below the octave. C7 lowers that 7th one fret. Cm7 also lowers the 3rd. Cm7b5 also lowers the 5th.',
  },
  third: {
    term: '3rd',
    meaning:
      'The third note of the scale, counting the root as 1. It decides whether a chord sounds major or minor.',
  },
  triad: {
    term: 'Triad',
    meaning: 'A three-note chord: root, 3rd and 5th. On bass you usually play the notes one at a time.',
  },
  twoFiveOne: {
    term: '2-5-1',
    meaning:
      'The 2 chord, the 5 chord, then the 1 chord. The 5 builds tension and the 1 brings it home. Putting the 6 chord in front makes it a longer run home.',
  },
  walkingLine: {
    term: 'Walking line',
    meaning: 'A bass line with one note on every beat, moving smoothly from each chord to the next.',
  },
};

export type GlossaryTerm = keyof typeof GLOSSARY;

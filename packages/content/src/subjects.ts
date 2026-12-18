/**
 * Subjects and skills. Everything in the app hangs off this tree:
 * subject -> skill -> content items (words, sums, clocks).
 * Grades use South African numbering: 'R' then 1..7.
 */
export type Grade = 'R' | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type SubjectId = 'english' | 'afrikaans' | 'maths' | 'science';

export type ActivityKind =
  | 'sight-read' // tutor marks "said it / not yet"
  | 'listen-find' // hear a word, tap it
  | 'word-cards' // flip picture to word
  | 'whats-this' // type the word for a picture
  | 'word-hunt'
  | 'match-it'
  | 'sequence' // fill the gaps in a number pattern
  | 'sum' // type the answer to a sum
  | 'clock'; // read or set a clock

export interface Skill {
  id: string;
  subject: SubjectId;
  name: string;
  grades: [Grade, Grade];
  activities: ActivityKind[];
  status: 'live' | 'planned';
}

export interface Subject {
  id: SubjectId;
  name: string;
  status: 'live' | 'planned';
}

export const SUBJECTS: Subject[] = [
  { id: 'english', name: 'English', status: 'live' },
  { id: 'maths', name: 'Maths', status: 'live' },
  { id: 'afrikaans', name: 'Afrikaans', status: 'planned' },
  { id: 'science', name: 'Science', status: 'planned' },
];

export const SKILLS: Skill[] = [
  { id: 'en-letter-sounds', subject: 'english', name: 'Letter sounds', grades: ['R', 1], activities: ['listen-find', 'match-it'], status: 'planned' },
  { id: 'en-sight-words', subject: 'english', name: 'Sight words', grades: ['R', 3], activities: ['sight-read', 'listen-find'], status: 'live' },
  { id: 'en-picture-words', subject: 'english', name: 'Picture words', grades: ['R', 3], activities: ['word-cards', 'whats-this', 'word-hunt', 'match-it'], status: 'live' },
  { id: 'ma-counting', subject: 'maths', name: 'Counting on and back', grades: ['R', 1], activities: ['sequence'], status: 'live' },
  { id: 'ma-skip-counting', subject: 'maths', name: 'Skip counting', grades: [1, 3], activities: ['sequence'], status: 'live' },
  { id: 'ma-add-subtract', subject: 'maths', name: 'Adding and subtracting', grades: [1, 3], activities: ['sum'], status: 'live' },
  { id: 'ma-times-tables', subject: 'maths', name: 'Times tables', grades: [2, 4], activities: ['sum'], status: 'live' },
  { id: 'ma-time', subject: 'maths', name: 'Telling the time', grades: [1, 3], activities: ['clock'], status: 'live' },
];

const gradeRank = (g: Grade) => (g === 'R' ? 0 : g);

export function skillsFor(subject: SubjectId, grade?: Grade): Skill[] {
  return SKILLS.filter((s) => {
    if (s.subject !== subject) return false;
    if (grade === undefined) return true;
    return gradeRank(s.grades[0]) <= gradeRank(grade) && gradeRank(grade) <= gradeRank(s.grades[1]);
  });
}

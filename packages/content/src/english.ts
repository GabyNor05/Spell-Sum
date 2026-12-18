/**
 * English content. Sight-word levels are grouped from the Dolch lists by grade.
 * TODO: align Levels 1-2 with the school's Nelson "New Way" Red Level word list.
 */
export type HelpLanguage = 'ar' | 'af';

export interface SightWordLevel {
  name: string;
  grade: string;
  words: string[];
}

export const SIGHT_WORD_LEVELS: SightWordLevel[] = [
  { name: 'Level 1', grade: 'Grade R', words: ['I', 'a', 'am', 'is', 'it', 'in', 'the', 'and', 'my', 'me', 'see', 'go', 'up', 'we', 'can', 'to', 'no', 'look'] },
  { name: 'Level 2', grade: 'Grade R–1', words: ['you', 'he', 'she', 'at', 'on', 'like', 'this', 'here', 'come', 'play', 'run', 'big', 'little', 'said', 'for', 'not', 'one', 'two', 'red', 'yes'] },
  { name: 'Level 3', grade: 'Grade 1', words: ['all', 'are', 'be', 'but', 'came', 'did', 'do', 'eat', 'get', 'good', 'have', 'into', 'must', 'new', 'now', 'our', 'out', 'please', 'ran', 'saw', 'say', 'so', 'that', 'there', 'they', 'was', 'went', 'what', 'who', 'will', 'with'] },
  { name: 'Level 4', grade: 'Grade 2', words: ['after', 'again', 'any', 'ask', 'by', 'could', 'every', 'from', 'give', 'going', 'had', 'has', 'her', 'him', 'his', 'how', 'just', 'know', 'let', 'live', 'of', 'old', 'once', 'open', 'over', 'put', 'some', 'stop', 'take', 'thank', 'them', 'then', 'think', 'walk', 'were', 'when'] },
  { name: 'Level 5', grade: 'Grade 3', words: ['always', 'around', 'because', 'been', 'before', 'both', 'buy', 'call', 'does', "don't", 'first', 'found', 'gave', 'goes', 'made', 'many', 'off', 'or', 'pull', 'read', 'right', 'sleep', 'tell', 'their', 'these', 'those', 'upon', 'use', 'very', 'which', 'why', 'work', 'would', 'write', 'your'] },
];

/** Example sentences for the "In a sentence" button. */
export const SIGHT_WORD_EXAMPLES: Record<string, string> = {
  I: 'I like my dog.', a: 'I see a cat.', am: 'I am happy.', is: 'It is big.', it: 'Look at it!', in: 'The fish is in the water.',
  the: 'The sun is hot.', and: 'Mom and Dad.', my: 'This is my book.', me: 'Look at me!', see: 'I see a bird.', go: 'We go to school.',
  up: 'Look up!', we: 'We can play.', can: 'I can run.', to: 'I go to the shop.', no: 'No, thank you.', look: 'Look at the moon.',
  you: 'I like you.', he: 'He is tall.', she: 'She can sing.', at: 'Look at me.', on: 'The cat is on the bed.', like: 'I like apples.',
  this: 'This is a ball.', here: 'Come here!', come: 'Come and play.', play: 'We play outside.', run: 'I can run fast.', big: 'The dog is big.',
  little: 'A little fish.', said: 'Mom said yes.', for: 'This is for you.', not: 'It is not cold.', one: 'I have one hat.', two: 'I see two birds.',
  red: 'The apple is red.', yes: 'Yes, I can!', all: 'We all play.', are: 'You are kind.', be: 'Be good.', but: 'I am small but fast.',
  came: 'She came home.', did: 'I did it!', do: 'I do my work.', eat: 'We eat lunch.', get: 'Get the ball.', good: 'Good job!',
  have: 'I have a cat.', into: 'Jump into the pool.', must: 'I must sleep.', new: 'I have new shoes.', now: 'Come now.', our: 'This is our class.',
  out: 'Go out to play.', please: 'Please sit down.', ran: 'The dog ran.', saw: 'I saw a frog.', say: 'Say hello.', so: 'I am so happy.',
  that: 'I like that.', there: 'Look over there.', they: 'They are my friends.', was: 'It was fun.', went: 'We went home.', what: 'What is this?',
  who: 'Who is that?', will: 'I will help.', with: 'Come with me.',
};

export interface PictureWord {
  id: string;
  /** Placeholder picture until the illustration set exists. */
  emoji: string;
  en: string;
  translations: Record<HelpLanguage, string>;
}

const pw = (emoji: string, en: string, ar: string, af: string): PictureWord => ({ id: `pw-${en}`, emoji, en, translations: { ar, af } });

export const PICTURE_WORDS: PictureWord[] = [
  pw('🐶', 'dog', 'كلب', 'hond'), pw('🐱', 'cat', 'قطة', 'kat'), pw('🐟', 'fish', 'سمكة', 'vis'), pw('🐦', 'bird', 'عصفور', 'voël'),
  pw('🐸', 'frog', 'ضفدع', 'padda'), pw('🦆', 'duck', 'بطة', 'eend'), pw('🍎', 'apple', 'تفاحة', 'appel'), pw('🍌', 'banana', 'موزة', 'piesang'),
  pw('🥛', 'milk', 'حليب', 'melk'), pw('🥚', 'egg', 'بيضة', 'eier'), pw('☀️', 'sun', 'شمس', 'son'), pw('🌙', 'moon', 'قمر', 'maan'),
  pw('⭐', 'star', 'نجمة', 'ster'), pw('🌳', 'tree', 'شجرة', 'boom'), pw('🏠', 'house', 'بيت', 'huis'), pw('🚗', 'car', 'سيارة', 'kar'),
  pw('⚽', 'ball', 'كرة', 'bal'), pw('📖', 'book', 'كتاب', 'boek'), pw('🛏️', 'bed', 'سرير', 'bed'), pw('🌸', 'flower', 'زهرة', 'blom'),
];

/** Speech-synthesis language codes for each help language. */
export const HELP_VOICE: Record<HelpLanguage, string> = { ar: 'ar-SA', af: 'af-ZA' };
export const HELP_NAME: Record<HelpLanguage, string> = { ar: 'Arabic', af: 'Afrikaans' };

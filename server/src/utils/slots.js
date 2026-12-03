export const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

export const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

export const SLOT_ORDER = {
  morning: 0,
  after_breakfast: 1,
  after_lunch: 2,
  after_dinner: 3,
};

export const MAX_READINGS_PER_DAY = 4;

export function getDuplicateSlotMessage(slot) {
  const label = SLOT_LABELS[slot] || slot;
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

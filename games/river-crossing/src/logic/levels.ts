import type { Level } from './puzzle';

/** The classic: a farmer, a wolf, a sheep and a cabbage (农夫、狼、羊、白菜). */
export const classicLevel: Level = {
  id: 'classic',
  items: ['farmer', 'wolf', 'sheep', 'cabbage'],
  pilots: ['farmer'],
  boatSeats: 2,
  conflicts: [
    { threat: 'wolf', victim: 'sheep' },
    { threat: 'sheep', victim: 'cabbage' },
  ],
  guardians: ['farmer'],
  startBank: 'left',
  goalBank: 'right',
};

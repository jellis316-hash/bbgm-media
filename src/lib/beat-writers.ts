const FIRST_NAMES = [
  "Mike", "Sarah", "Chris", "Dana", "Kevin",
  "Laura", "Marcus", "Rachel", "Tony", "Jess",
  "Andre", "Megan", "Pat", "Erin", "Damon",
  "Nora", "Jay", "Carmen", "Terrence", "Sloane",
  "Bryce", "Hallie", "Malik", "Kate", "Corey",
  "Priya", "Devin", "Simone", "Ian", "Lucia",
];

const LAST_NAMES = [
  "Dwyer", "Halpern", "Cortez", "McAllister", "Navarro",
  "Landon", "Holloway", "Rhodes", "Kaplan", "DeRosa",
  "Whitley", "Berman", "O'Neil", "Feldman", "Brewer",
  "Carver", "Donnelly", "Reeves", "Okoro", "Sinclair",
  "Tran", "Marchetti", "Vogel", "Pennington", "Guerrero",
  "Matsuda", "Callahan", "Stein", "Okafor", "Lindgren",
];

/**
 * Deterministic beat writer name from teamId.
 * Same teamId always produces the same name.
 */
export function generateBeatWriterName(teamId: string): string {
  const hash = teamId
    .split("")
    .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const firstName = FIRST_NAMES[hash % FIRST_NAMES.length];
  const lastName = LAST_NAMES[(hash * 7 + 13) % LAST_NAMES.length];
  return `${firstName} ${lastName}`;
}

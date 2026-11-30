// Levels after the list ends cost the same as the last one.
const getNeededXp = (level, levelXp) => levelXp[level - 1] ?? levelXp.at(-1);

// Turns a total amount of XP into a level and the XP inside that level.
// levelXp is the XP needed for each level, from the database.
export function getLevelFromXp(totalXp, levelXp) {
  let level = 1;
  let xp = totalXp;

  while (xp >= getNeededXp(level, levelXp)) {
    xp -= getNeededXp(level, levelXp);
    level += 1;
  }

  return { level, xp, needed: getNeededXp(level, levelXp) };
}

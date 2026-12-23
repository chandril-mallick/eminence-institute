// Firestore Spark-quota simulation for one exam sitting. ESTIMATE ONLY —
// not a load test. Run: node scripts/quota-sim.mjs
// Spark free tier: 50,000 reads/day, 20,000 writes/day.
const SPARK = { reads: 50000, writes: 20000 };
function sitting(students, hours = 3, autosaveMin = 3) {
  const autosaves = Math.floor((hours * 60) / autosaveMin);
  const writes = students * (1 /* attempt create */ + autosaves
    + 1 /* submit */ + 1 /* score */ + 1 /* leaderboard */);
  const reads = students * (
    2 /* auth profile + blocked check */ + 1 /* dashboard index (amortised) */
    + 1 /* paper */ + 1 /* attempt lookup */ + 1 /* rules get test on create */
    + 1 /* answer key */ + 1 /* rules get test on submit/score */
    + 20 /* top-20 leaderboard listener, worst case */
    + 2 /* rank count queries */);
  return { students, autosavesPerStudent: autosaves, writes, reads,
    writesPct: Math.round(writes / SPARK.writes * 100),
    readsPct: Math.round(reads / SPARK.reads * 100) };
}
for (const n of [50, 100, 200, 500, 1000]) console.log(sitting(n));
console.log("\nNote: 10-15s autosave sync at 200 students/3h would be",
  200 * (3 * 3600 / 15), "writes — ~7x the whole Spark daily quota.",
  "That is why server autosave is batched (~3 min) with instant on-device backup.");

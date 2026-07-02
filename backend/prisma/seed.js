// Orchestrates the individual seed scripts in dependency order.
// Each script manages its own PrismaClient lifecycle and $disconnect, so we
// run them as separate child processes and stop on the first failure.
const { execFileSync } = require("child_process");
const path = require("path");

const scripts = [
  "seedActivities.js", // activity catalog (referenced by users + events)
  "seedUsers.js",      // users + profiles (reads activities)
  "seedEvents.js",     // events + members (reads users + activities)
  "seedMessages.js",   // chat messages (reads events + members)
];

for (const script of scripts) {
  console.log(`\n=== Seeding: ${script} ===`);
  execFileSync("node", [path.join(__dirname, script)], { stdio: "inherit" });
}

console.log("\nAll seeds completed.");

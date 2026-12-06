/**
 * Refreshes mood trend, memory items and the context card for every active student.
 * The app already runs it after each chat. Use this to rebuild it by hand.
 * Usage: pnpm memory:refresh
 */
import { prisma } from "@mindguard/db";
import { refreshMemory } from "../src/agents/memory";

const students = await prisma.user.findMany({ where: { role: "STUDENT", status: "ACTIVE" }, select: { id: true, name: true } });
for (const s of students) {
  const r = await refreshMemory(s.id);
  console.log(`  ${s.name.padEnd(20)} trend ${r.trend.toLowerCase().padEnd(9)} declining days ${r.decliningDays}  card v${r.cardVersion ?? "-"}`);
}
console.log(`Memory refreshed for ${students.length} students.`);
await prisma.$disconnect();

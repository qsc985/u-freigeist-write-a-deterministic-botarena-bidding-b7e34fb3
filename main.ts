// BotArena bidding strategy (deterministic, no randomness, no clock).
//
// Strategy note: for each moment, cost = 3 * size and room = ceiling - cost.
// If size exceeds the remaining capacity or room < 1 there is no valid bid,
// so we pass. Otherwise we always bid, taking a margin above cost equal to
// a fraction of the room. The fraction grows when capacity is scarce
// relative to the orders left (31 - order): scarce capacity is priced high,
// so we only win orders the opponent values little, preserving units for
// later orders. It shrinks when capacity is plentiful, and in the endgame
// (orders 26-30) unused capacity is worthless, so we bid aggressively low
// to convert it. Orders with high profit per capacity unit (room / size)
// also get a lower fraction, because winning them is worth more per unit
// spent; low-density orders are priced nearer the ceiling. A small order
// whose win would strand fewer than 5 units with many orders left carries a
// reserve premium, keeping capacity usable for a later large order. Seat 2 bids one
// point lower than seat 1 would, since seat 1 wins ties. The result is
// always clamped into [cost + 1, ceiling], so every bid is valid.

import * as fs from "node:fs";
import * as path from "node:path";

interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

function clamp(value: number, lo: number, hi: number): number {
  if (value < lo) return lo;
  if (value > hi) return hi;
  return value;
}

// Fraction of the room (ceiling - cost) taken as margin above cost + 1.
function marginFraction(m: Moment, room: number): number {
  const ordersLeft = 31 - m.order; // including this order, 1..30
  const capacityPerOrder = m.capacity / ordersLeft;
  // Scarcity: 0 when we hold >= 1.5 units per remaining order (plentiful),
  // approaching 1 when we hold almost nothing per remaining order.
  const scarcity = clamp(1 - capacityPerOrder / 1.5, 0, 1);
  // Profit density: room earned per capacity unit spent.
  const density = room / m.size;

  let fraction = 0.30 + 0.45 * scarcity - 0.03 * density;
  // Reserve premium: if winning this small order would leave fewer than 5
  // units while many orders remain, price it high so capacity stays
  // available for a later large order (size 4-5) instead of being stranded
  // in fragments too small to serve one.
  const leftAfterWin = m.capacity - m.size;
  if (m.size <= 2 && leftAfterWin < 5 && ordersLeft > 8) {
    fraction += 0.15;
  }
  // Endgame: leftover capacity after order 30 is worthless, so shade down,
  // hardest on the very last order, where any margin above cost + 1 that
  // loses the order earns nothing at all.
  if (m.order >= 26) {
    fraction -= 0.06 * (m.order - 25);
  }
  if (m.order === 30) {
    fraction = Math.min(fraction, 0.1);
  }
  return clamp(fraction, 0.05, 0.9);
}

function decide(m: Moment): string {
  const cost = 3 * m.size;
  const room = m.ceiling - cost;
  if (m.size > m.capacity || room < 1) {
    return "pass";
  }

  const fraction = marginFraction(m, room);

  let bid = cost + 1 + Math.floor(fraction * (room - 1));
  // Seat 1 wins ties, so seat 2 must undercut by a point to win the same duel.
  if (m.seat === 2) {
    bid -= 1;
  }
  bid = clamp(bid, cost + 1, m.ceiling);
  return String(bid);
}

function main(): void {
  const inputDir = process.env.INPUT_DIR || "/input";
  const outputDir = process.env.OUTPUT_DIR || "/output";
  const files = fs
    .readdirSync(inputDir)
    .filter((name: string) => name.endsWith(".in"))
    .sort();
  if (files.length === 0) {
    return;
  }
  const inputName = files[0];
  const id = inputName.slice(0, -".in".length);
  const text = fs.readFileSync(path.join(inputDir, inputName), "utf8");
  const lines = text.split(/\r?\n/).filter((line: string) => line.trim() !== "");
  const n = lines.length > 0 ? parseInt(lines[0], 10) : 0;

  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const parts = (lines[i + 1] || "").trim().split(/\s+/).map(Number);
    const moment: Moment = {
      order: parts[0],
      size: parts[1],
      ceiling: parts[2],
      capacity: parts[3],
      seat: parts[4],
    };
    answers.push(decide(moment));
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, id + ".out"), answers.join("\n") + "\n", "utf8");
}

main();

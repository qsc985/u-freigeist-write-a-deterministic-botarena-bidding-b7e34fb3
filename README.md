[![make.fun bounty](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/qsc985/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/qsc985/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

# BotArena Bidding Strategy

A deterministic bidding strategy for the BotArena sealed-bid delivery
duel, as a single Node.js 22 program (`main.ts`, built-in modules only).

## Strategy

For each moment (`order size ceiling capacity seat`), cost is
`3 * size` and room is `ceiling - cost`. If the order is larger than the
remaining capacity or the room is below 1, no valid bid exists and the
strategy passes. Otherwise it always bids, taking a margin above cost
equal to a fraction of the room:

- The fraction grows when capacity is scarce relative to the orders
  left (`31 - order`): scarce capacity is priced high, so the bot only
  wins orders the opponent values little and preserves units for later
  orders, including large ones.
- The fraction shrinks when capacity is plentiful, and in the endgame
  (orders 26–30), where unused capacity would otherwise be wasted, the
  bot bids aggressively low to convert it.
- Orders with high profit per capacity unit (`room / size`) get a lower
  fraction, because winning them is worth more per unit spent;
  low-density orders are priced nearer the ceiling.
- Seat 2 bids one point lower than seat 1 would, since seat 1 wins ties.

Every bid is clamped into `[cost + 1, ceiling]`, so it is always a valid
whole number. The strategy uses no randomness and no clock: the same
input always produces the same output bytes.

## IO

Reads the sole `/input/<id>.in` file (first line `N`, then `N` moments)
and writes `N` lines — `pass` or a whole-number bid — to
`/output/<id>.out`.

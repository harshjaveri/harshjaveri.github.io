// Takes recorded flights from the two drone repositories and keeps only what the site replays.
//   node tools/pack_flights.mjs <folder that holds both repositories>
// Positions, maps and results are copied as recorded. Nothing is invented or smoothed.
import { readFileSync, writeFileSync } from 'node:fs'
const from = process.argv[2], out = `${import.meta.dirname}/../src/sim/runs`
const read = f => { let run; new Function('REPLAY', readFileSync(f, 'utf8'))(d => { run = d }); return run }

for (const id of ['normal', 'wind', 'blank_fail']) {
  const d = read(`${from}/GPS-Denied-NAV-drone/docs/runs/${id}.js`), { step, unit, plain, world, pos, quat, est, box, events, result } = d
  writeFileSync(`${out}/delivery-${id}.json`, JSON.stringify({ step, unit, plain, world, pos, quat, est, box, events, result }))
}
for (const id of ['plain_two', 'no_scanner', 'one', 'two']) {
  const d = read(`${from}/2-Drones-communication/docs/runs/${id}.js`), { step, map_step, laser_step, laser_bins, path_step, grid, plain, world, cover, link, result } = d
  const drones = d.drones.map(({ pos, quat, est, laser, map, found, events }) => ({ pos, quat, est, laser, map, found, events }))
  writeFileSync(`${out}/search-${id}.json`, JSON.stringify({ step, map_step, laser_step, laser_bins, path_step, grid, plain, world, cover, link, result, drones }))
}

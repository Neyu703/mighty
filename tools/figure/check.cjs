// writes the posed vertices of every exercise at several moments: node check.cjs <render.html> <look> <out.json>
const fs = require('fs');
const path = require('path');
const { OUT, open } = require('./serve.cjs');

(async () => {
  const [page, look, out] = process.argv.slice(2);
  const { tab, close } = await open(page, look);
  const poses = {};
  for (const name of ['squat', 'latpulldown']) {
    for (const t of Array.from({ length: 15 }, (_, i) => (1 - Math.cos((Math.PI * i) / 14)) / 2)) {
      poses[`${name}:${t}`] = await tab.evaluate(([n, m]) => posed(n, m), [name, t]);
    }
  }
  fs.writeFileSync(path.join(OUT, out), JSON.stringify(poses));
  await close();
})();

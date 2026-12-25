// usage: node shot5.cjs jobs.json <look>   jobs: [name, expression] -> f/<name>.png
const fs = require('fs');
const path = require('path');
const { OUT, open } = require('./serve.cjs');

(async () => {
  const [jobs, look] = process.argv.slice(2);
  const { tab, close } = await open('render5.html', look);
  fs.mkdirSync(path.join(OUT, 'f'), { recursive: true });
  for (const [name, expression] of JSON.parse(fs.readFileSync(path.join(OUT, jobs)))) {
    const url = await tab.evaluate(expression);
    fs.writeFileSync(path.join(OUT, 'f', `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await close();
})();

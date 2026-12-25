// shared by check.cjs and shot5.cjs: serves the work folder and renders in a headless browser
const fs = require('fs');
const http = require('http');
const path = require('path');
const { createRequire } = require('module');

const WORK = path.resolve(process.env.FIGURE_WORK || 'E:/Projects/mighty-figure');
const OUT = path.join(WORK, 'v3');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const { chromium } = createRequire(path.join(WORK, 'js', 'package.json'))('playwright');

async function open(page, query) {
  const server = http.createServer((request, response) => {
    const url = request.url.split('?')[0];
    // pages come from the repo, everything else from the work folder
    const file = url === `/v3/${page}` ? path.join(__dirname, page) : path.join(WORK, url);
    fs.readFile(file, (error, data) => {
      if (error) {
        response.statusCode = 404;
        return response.end();
      }
      response.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
      response.end(data);
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  // the installed Edge, so nothing has to be downloaded; FIGURE_BROWSER picks another channel
  const browser = await chromium.launch({
    channel: process.env.FIGURE_BROWSER || 'msedge',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const tab = await browser.newPage();
  tab.on('pageerror', (error) => console.log('ERR', error.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/v3/${page}?${query}`);
  await tab.waitForFunction('window.ready', null, { timeout: 300000 });
  return {
    tab,
    async close() {
      await browser.close();
      server.close();
    },
  };
}

module.exports = { OUT, open };

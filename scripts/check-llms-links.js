const fs = require('fs');
const path = require('path');
const { deadLinks } = require('../gulp/helpers/llms-links');

// Checks that llms.txt and its topic guides only link to pages of this site that were built.
// check:links does not see these links: it reads the HTML pages.
const site = process.argv[2] || 'public';
const index = path.join(site, 'llms.txt');

if (!fs.existsSync(index)) {
  console.error(`check:llms: no ${index}, build the site first`);
  process.exit(1);
}

const guidesDir = path.join(site, 'llms');
const guides = fs.existsSync(guidesDir)
  ? fs.readdirSync(guidesDir).filter(name => name.endsWith('.md')).sort().map(name => path.join(guidesDir, name))
  : [];

let dead = 0;
for (const file of [index, ...guides]) {
  for (const url of deadLinks(fs.readFileSync(file, 'utf8'), site)) {
    console.error(`check:llms: ${file} links to ${url}, which the build did not publish`);
    dead++;
  }
}

if (dead > 0) {
  process.exit(1);
}
console.log(`check:llms: every link to this site in ${index} and ${guides.length} guides exists`);

const { writeFileSync } = require("node:fs");

async function main() {

const token = process.env.PAT_TOKEN || process.env.GITHUB_TOKEN;
const username = process.env.GITHUB_USERNAME;

if (!token || !username) {
  throw new Error("PAT_TOKEN and GITHUB_USERNAME are required.");
}

const query = `
  query($username: String!) {
    user(login: $username) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: "Bearer " + token,
    "Content-Type": "application/json",
    "User-Agent": "contribution-city-generator"
  },
  body: JSON.stringify({ query, variables: { username } })
});

if (!response.ok) {
  throw new Error("GitHub GraphQL request failed: HTTP " + response.status);
}

const payload = await response.json();

if (payload.errors?.length) {
  throw new Error("GitHub GraphQL error: " + payload.errors.map((e) => e.message).join("; "));
}

const calendar = payload.data?.user?.contributionsCollection?.contributionCalendar;

if (!calendar?.weeks?.length) {
  throw new Error("No contribution calendar was returned for " + username + ".");
}

const allDays = calendar.weeks
  .flatMap((week) => week.contributionDays)
  .sort((a, b) => a.date.localeCompare(b.date));

const lastSevenDays = allDays.slice(-7);

if (lastSevenDays.length !== 7) {
  throw new Error("Expected seven days of contribution data; received " + lastSevenDays.length + ".");
}

const weekTotal = lastSevenDays.reduce((sum, day) => sum + day.contributionCount, 0);
const yearTotal = calendar.totalContributions ??
  allDays.reduce((sum, day) => sum + day.contributionCount, 0);

const WIDTH = 1440;
const HEIGHT = 720;
const BASE_Y = 470;
const COLORS = {
  front: "#252b36",
  side: "#151a23",
  roof: "#566173",
  edge: "#79869a",
  window: "#d5b68c",
  accent: "#a33a42",
  muted: "#9ba5b4",
  white: "#eef0f4"
};

function dateParts(isoDate) {
  const date = new Date(isoDate + "T00:00:00Z");
  return {
    weekday: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).toUpperCase(),
    label: date.getUTCDate().toString().padStart(2, "0") + " " +
      date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase()
  };
}

function createBuilding(day, index) {
  const count = day.contributionCount;
  const centerX = 125 + index * 198;
  const width = 126;
  const depth = 76;
  const height = count === 0 ? 18 : Math.min(250, 52 + Math.log2(count + 1) * 34);

  const topBack = [centerX, BASE_Y - height - depth / 2];
  const topRight = [centerX + width / 2, BASE_Y - height];
  const topFront = [centerX, BASE_Y - height + depth / 2];
  const topLeft = [centerX - width / 2, BASE_Y - height];
  const baseBack = [centerX, BASE_Y - depth / 2];
  const baseRight = [centerX + width / 2, BASE_Y];
  const baseFront = [centerX, BASE_Y + depth / 2];
  const baseLeft = [centerX - width / 2, BASE_Y];

  const point = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  const polygon = (points) => points.map(point).join(" ");
  let out = '<g>';

  out += '<polygon points="' + polygon([baseBack, baseRight, baseFront, baseLeft]) + '" fill="#0d1118" stroke="#394252" stroke-width="1"/>';
  out += '<polygon points="' + polygon([topLeft, topFront, baseFront, baseLeft]) + '" fill="' + COLORS.front + '" stroke="' + COLORS.edge + '" stroke-opacity=".55"/>';
  out += '<polygon points="' + polygon([topFront, topRight, baseRight, baseFront]) + '" fill="' + COLORS.side + '" stroke="' + COLORS.edge + '" stroke-opacity=".55"/>';
  out += '<polygon points="' + polygon([topBack, topRight, topFront, topLeft]) + '" fill="' + COLORS.roof + '" stroke="' + COLORS.edge + '" stroke-width="1"/>';

  if (count > 0) {
    const rows = Math.max(1, Math.min(5, Math.floor(height / 42)));
    for (let row = 0; row < rows; row++) {
      const wy = BASE_Y - height + 20 + row * 39;
      for (let col = 0; col < 3; col++) {
        const wx = centerX - 48 + col * 18;
        const opacity = Math.max(0.25, Math.min(0.95, 0.25 + count / 18));
        out += '<rect x="' + wx + '" y="' + wy + '" width="8" height="12" rx="1" fill="' + COLORS.window + '" opacity="' + opacity.toFixed(2) + '"/>';
      }
      for (let col = 0; col < 2; col++) {
        const wx = centerX + 13 + col * 17;
        out += '<path d="M' + wx + ' ' + (wy + 8) + ' l8 -4 v12 l-8 4 Z" fill="' + COLORS.window + '" opacity=".55"/>';
      }
    }

    out += '<path d="M' + centerX + ' ' + (BASE_Y - height - depth / 2) + ' v-19" stroke="' + COLORS.accent + '" stroke-width="3"/>';
    out += '<circle cx="' + centerX + '" cy="' + (BASE_Y - height - depth / 2 - 20) + '" r="4" fill="' + COLORS.accent + '"/>';
  } else {
    out += '<path d="M' + (centerX - 24) + ' ' + (BASE_Y - 11) + ' h48" stroke="#657080" stroke-width="2" stroke-dasharray="4 5"/>';
  }

  const parts = dateParts(day.date);
  out += '<text x="' + centerX + '" y="565" text-anchor="middle" fill="' + COLORS.white + '" font-family="monospace" font-size="17" letter-spacing="2">' + parts.weekday + '</text>';
  out += '<text x="' + centerX + '" y="590" text-anchor="middle" fill="' + COLORS.muted + '" font-family="monospace" font-size="13">' + parts.label + '</text>';
  out += '<text x="' + centerX + '" y="625" text-anchor="middle" fill="' + (count > 0 ? COLORS.window : COLORS.muted) + '" font-family="monospace" font-size="15">' + count + ' contributions</text>';
  out += '</g>';

  return out;
}

let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="title desc">
<title id="title">${username}'s Contribution City</title>
<desc id="desc">An isometric city representing the last seven days of GitHub contributions. The city contains ${weekTotal} contributions this week.</desc>
<defs>
  <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#080a0f"/>
    <stop offset="1" stop-color="#151a24"/>
  </linearGradient>
  <linearGradient id="street" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1b222e"/>
    <stop offset="1" stop-color="#0c1017"/>
  </linearGradient>
</defs>
<rect width="1440" height="720" rx="18" fill="url(#background)"/>
<g fill="#d7dce5" opacity=".55">
  <circle cx="95" cy="88" r="2"/><circle cx="252" cy="54" r="1.5"/><circle cx="414" cy="112" r="2"/>
  <circle cx="612" cy="64" r="1.5"/><circle cx="812" cy="96" r="2"/><circle cx="1007" cy="58" r="1.5"/>
  <circle cx="1195" cy="106" r="2"/><circle cx="1330" cy="70" r="1.5"/><circle cx="1380" cy="180" r="1.5"/>
</g>
<text x="64" y="66" fill="#eef0f4" font-family="monospace" font-size="19" letter-spacing="5">CONTRIBUTION CITY</text>
<text x="64" y="96" fill="#9ba5b4" font-family="monospace" font-size="12" letter-spacing="2">LAST SEVEN DAYS · ${username.toUpperCase()}</text>
<g opacity=".6" stroke="#303949" stroke-width="1">
  <path d="M0 490 L720 155 L1440 490"/>
  <path d="M0 530 L720 195 L1440 530"/>
  <path d="M0 570 L720 235 L1440 570"/>
  <path d="M80 720 L720 350 L1360 720"/>
  <path d="M250 720 L720 450 L1190 720"/>
</g>
<path d="M0 490 L720 155 L1440 490 L1440 720 L0 720 Z" fill="url(#street)" opacity=".7"/>
<path d="M0 610 L720 275 L1440 610" stroke="#6e2934" stroke-width="2" opacity=".6"/>
`;

for (let i = 0; i < lastSevenDays.length; i++) {
  svg += createBuilding(lastSevenDays[i], i);
}

svg += `
<path d="M64 655 H1376" stroke="#6e2934" stroke-width="1" opacity=".9"/>
<text x="64" y="688" fill="#9ba5b4" font-family="monospace" font-size="12" letter-spacing="2">YEAR ${yearTotal}  /  THIS WEEK ${weekTotal}</text>
<text x="1376" y="688" text-anchor="end" fill="#707b8c" font-family="monospace" font-size="11">UPDATED FROM GITHUB CONTRIBUTION CALENDAR</text>
</svg>
`;

writeFileSync("contribution-city.svg", svg, "utf8");
console.log("Generated contribution-city.svg for " + username + " (" + weekTotal + " contributions in the last seven days).");

}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

// Draws a video of a published topic: DATABASE_URL=… node scripts/video/render.mjs dots-and-vowels out.mp4
// VIDEO_STILLS=folder saves one picture of every scene instead, for a look.
// The storyboard stands next to this file; the texts of the sides, the works
// and the question come from the database, and every quote is looked up in the
// library: a quote that is not there word for word stops the work.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { chromium } from "playwright";

const HERE = dirname(fileURLToPath(import.meta.url));
const FONTS = join(HERE, "../../node_modules");
const FPS = 30;
const WORKERS = 4;
const CANONS = { sunni: "суннитский источник", shia: "шиитский источник" };
const RECOGNITIONS = {
  tradition: "принято традицией",
  research_majority: "принято большинством исследователей",
  minority: "гипотеза меньшинства",
};

const [name, out] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(name ?? "")) throw new Error("Usage: render.mjs <storyboard> <out.mp4>");
const { default: story } = await import(`./${name}.mjs`);

async function load() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("SET search_path TO public, library, extensions");
  const { rows: topics } = await client.query(
    `SELECT t.id, x.title, x.question FROM topics t JOIN topic_texts x ON x.topic_id = t.id AND x.locale = 'ru'
     WHERE t.slug = $1 AND t.status = 'published'`,
    [story.slug],
  );
  if (!topics[0]) throw new Error(`${story.slug} is not published`);
  const { rows: positions } = await client.query(
    `SELECT p.holder, p.recognition, s.title AS side FROM topic_positions p
     JOIN position_side_texts s ON s.side_id = p.side_id AND s.locale = 'ru'
     WHERE p.topic_id = $1 AND p.locale = 'ru' ORDER BY p.position`,
    [topics[0].id],
  );
  const works = new Map();
  const fill = async (item) => {
    const { rows } = await client.query(
      `SELECT x.content, w.id, w.canon, w.titles->>'ru' AS title, w.titles->>'ru-short' AS short
       FROM texts x JOIN text_versions v ON v.id = x.version_id JOIN works w ON w.id = v.work_id
       WHERE x.address = $1::ltree AND v.language = 'ar' AND v.is_primary`,
      [item.address],
    );
    if (!rows[0]?.content.includes(item.quote)) throw new Error(`Not in ${item.address}: ${item.quote}`);
    for (const [ar, ru] of item.names ?? [])
      if (!item.quote.includes(ar) || !item.ru.includes(ru)) throw new Error(`Not in the quote or its translation: ${ar} — ${ru}`);
    const levels = item.address.split(".").slice(1);
    item.work = rows[0].short;
    item.number = levels.length === 2 ? levels.join(":") : levels.join(".");
    item.canon = CANONS[rows[0].canon];
    works.set(rows[0].id, rows[0].title);
  };
  for (const scene of story.scenes) for (const item of scene.quotes ?? [scene]) if (item.quote) await fill(item);
  await client.end();
  return {
    ...story,
    title: topics[0].title,
    question: topics[0].question,
    positions: positions.map((p) => ({ ...p, recognition: RECOGNITIONS[p.recognition] })),
    sources: [...works.values()],
    translationMark: "Перевод рабочий, специалистом не проверен",
    license: "Арабские тексты: корпус OpenITI, лицензия CC BY-NC-SA 4.0",
  };
}

function page(data) {
  const face = (family, file, weight, range) =>
    `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(join(FONTS, file)).toString("base64")})${range ? `;unicode-range:${range}` : ""}}`;
  const fonts = [
    face("Inter", "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "100 900", "U+0000-02FF,U+2000-206F"),
    face("Inter", "@fontsource-variable/inter/files/inter-cyrillic-wght-normal.woff2", "100 900", "U+0400-04FF,U+2116"),
    face("Amiri Quran", "@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2", "400"),
  ].join("\n");
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return `${readFileSync(join(HERE, "scene.html"), "utf8")}<style>${fonts}</style><script>build(${json}); seek(0);</script>`;
}

const run = (args) =>
  new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] });
    ffmpeg.on("error", reject);
    ffmpeg.done = new Promise((ok, no) => ffmpeg.on("close", (code) => (code ? no(new Error(`ffmpeg: ${code}`)) : ok())));
    resolve(ffmpeg);
  });

const data = await load();
const html = page(data);
const seconds = data.scenes.reduce((sum, s) => sum + s.seconds, 0);
const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined });
const open = async () => {
  const tab = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await tab.setContent(html);
  await tab.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load()));
    // Text taller than its place would be cut off by the frame.
    for (const s of scenes) if (s.root.scrollHeight > s.root.clientHeight) throw new Error(`Too much text in the scene at ${s.start}`);
  });
  return tab;
};
const shot = async (tab, t, options) => {
  await tab.evaluate((time) => seek(time), t);
  return tab.screenshot(options);
};

if (process.env.VIDEO_STILLS) {
  mkdirSync(process.env.VIDEO_STILLS, { recursive: true });
  const tab = await open();
  let start = 0;
  for (const [i, s] of data.scenes.entries()) {
    writeFileSync(join(process.env.VIDEO_STILLS, `${i}.png`), await shot(tab, start + s.seconds - 0.5, { type: "png" }));
    start += s.seconds;
  }
} else {
  const work = mkdtempSync(join(tmpdir(), "video-"));
  const frames = Math.round(seconds * FPS);
  const size = Math.ceil(frames / WORKERS);
  // Each tab draws its own part of the film; the parts are joined unchanged.
  const parts = await Promise.all(
    Array.from({ length: WORKERS }, async (_, w) => {
      const file = join(work, `${w}.mp4`);
      const tab = await open();
      const ffmpeg = await run([
        "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-threads", "1", file,
      ]);
      for (let f = w * size; f < Math.min(frames, (w + 1) * size); f += 1) {
        const image = await shot(tab, f / FPS, { type: "jpeg", quality: 97 });
        if (!ffmpeg.stdin.write(image)) await new Promise((ok) => ffmpeg.stdin.once("drain", ok));
      }
      ffmpeg.stdin.end();
      await ffmpeg.done;
      return file;
    }),
  );
  writeFileSync(join(work, "list.txt"), parts.map((p) => `file '${p}'`).join("\n"));
  const join_ = await run(["-f", "concat", "-safe", "0", "-i", join(work, "list.txt"), "-c", "copy", "-movflags", "+faststart", out]);
  await join_.done;
  rmSync(work, { recursive: true });
  console.log(`${out}: ${seconds} s, ${frames} frames`);
}
await browser.close();

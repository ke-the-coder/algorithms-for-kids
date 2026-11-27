// Writes the two site pages around the games, during npm run release:
//   play/index.html  the hub: one card per game, linking play/<slug>/index.html
//   play/404.html    shown by the web host for any address that does not exist
// Each card's name, blurb and icon come from that game's own index.html, so a
// new game appears on the hub with nothing else to edit. Both pages are single
// self-contained files, like the games.
import { readFileSync, writeFileSync } from 'node:fs';

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const unescape = (text) =>
  text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const pick = (html, pattern) => unescape(html.match(pattern)?.[1]?.trim() ?? '');

// "Take turns with Beep. 和机器人哔哔轮流拿橡子。" -> English part, Chinese part.
function splitLanguages(text) {
  const at = text.search(/[㐀-鿿]/);
  return at < 0 ? [text, text] : [text.slice(0, at).trim(), text.slice(at).trim()];
}

function readGame(slug) {
  const html = readFileSync(`games/${slug}/index.html`, 'utf8');
  const title = pick(html, /<title>([^<]*)<\/title>/) || slug;
  const [en, zh = en] = title.split(/\s+·\s+/);
  const [blurbEn, blurbZh] = splitLanguages(pick(html, /<meta\s+name="description"\s+content="([^"]*)"/));
  const icon = pick(html, /<link\s+rel="icon"\s+href="([^"]*)"/);
  return { slug, en, zh, blurbEn, blurbZh, icon };
}

// Text in both languages; the page shows one, picked like the games pick theirs.
const both = (en, zh) => `<span class="t-en">${en}</span><span class="t-zh" lang="zh-CN">${zh}</span>`;

const icon = (svg) => `data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}`;

const HUB_ICON = icon(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#C9ECF8'/><circle cx='32' cy='32' r='21' fill='#FFC83D'/><path d='M26 21.5v21a1.5 1.5 0 0 0 2.3 1.3l16.4-10.5a1.5 1.5 0 0 0 0-2.6L28.3 20.2A1.5 1.5 0 0 0 26 21.5z' fill='#22324A'/></svg>",
);

const LOST_ICON = icon(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='#C9ECF8'/><path d='M22 23a10 10 0 1 1 15 9c-3 2-5 4-5 9' fill='none' stroke='#22324A' stroke-width='6' stroke-linecap='round'/><circle cx='32' cy='51' r='4' fill='#22324A'/></svg>",
);

// The language choice is shared with every game (see shared/i18n.ts): stored
// choice first, then the browser's languages, then English.
const LANG_SCRIPT = `<script>
      (function () {
        var KEY = 'algorithms-for-kids.lang';
        var root = document.documentElement;
        var titles = { en: root.getAttribute('data-title-en'), zh: root.getAttribute('data-title-zh') };
        var lang = null;
        try {
          lang = localStorage.getItem(KEY);
        } catch (e) {}
        if (lang !== 'en' && lang !== 'zh') {
          var prefs = navigator.languages || [navigator.language || ''];
          lang = 'en';
          for (var i = 0; i < prefs.length; i++) {
            var p = String(prefs[i] || '').toLowerCase();
            if (p.indexOf('zh') === 0) { lang = 'zh'; break; }
            if (p.indexOf('en') === 0) break;
          }
        }
        function show(next) {
          lang = next;
          root.setAttribute('data-lang', next);
          root.lang = next === 'zh' ? 'zh-CN' : 'en';
          if (titles[next]) document.title = titles[next];
          var buttons = document.querySelectorAll('[data-set-lang]');
          for (var j = 0; j < buttons.length; j++) {
            buttons[j].setAttribute('aria-pressed', String(buttons[j].getAttribute('data-set-lang') === next));
          }
        }
        show(lang);
        document.addEventListener('click', function (event) {
          var button = event.target.closest && event.target.closest('[data-set-lang]');
          if (!button) return;
          show(button.getAttribute('data-set-lang'));
          try {
            localStorage.setItem(KEY, lang);
          } catch (e) {}
        });
        document.addEventListener('DOMContentLoaded', function () {
          show(lang);
        });
      })();
    </script>`;

const BASE_STYLE = `:root {
        color-scheme: light;
        --ink: #22324a;
        --ink-soft: #44566c;
        --sky: #c9ecf8;
        --sky-pale: #eaf7fc;
        --grass: #8fd46a;
        --grass-far: #b4e3a5;
        --yellow: #ffc83d;
        --yellow-deep: #d4941a;
        --shade: rgba(34, 50, 74, 0.16);
        --font: ui-rounded, 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', 'Arial Rounded MT Bold', 'Segoe UI',
          system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif;
      }
      *,
      *::before,
      *::after {
        box-sizing: border-box;
      }
      html {
        background: var(--grass);
        -webkit-text-size-adjust: 100%;
        text-size-adjust: 100%;
      }
      body {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        margin: 0;
        background: linear-gradient(var(--sky) 0, var(--sky-pale) 26rem) var(--sky-pale);
        color: var(--ink);
        font-family: var(--font);
        font-size: 16px;
        line-height: 1.6;
        -webkit-tap-highlight-color: transparent;
      }
      h1,
      h2,
      p {
        margin: 0;
      }
      /* With no script, both languages show; once the choice is known, one does. */
      html[data-lang='en'] .t-zh,
      html[data-lang='zh'] .t-en {
        display: none;
      }
      :focus {
        outline: none;
      }
      :focus-visible {
        outline: 4px solid var(--ink);
        outline-offset: 3px;
      }

      /* ---------- sky ---------- */
      .sky {
        position: absolute;
        inset: 0 0 auto;
        height: 15rem;
        overflow: hidden;
        pointer-events: none;
      }
      .sun {
        position: absolute;
        right: clamp(1rem, 9vw, 7rem);
        top: 2.4rem;
        width: 5.5rem;
        height: 5.5rem;
        border-radius: 50%;
        background: #ffdd6e;
        box-shadow: 0 0 0 1.1rem rgba(255, 236, 160, 0.55);
      }
      .cloud {
        position: absolute;
        fill: #fff;
        animation: drift 60s linear infinite alternate;
      }
      .cloud.a {
        left: 46%;
        top: 1.6rem;
        width: 8.5rem;
      }
      .cloud.b {
        right: 7%;
        top: 8.2rem;
        width: 6rem;
        animation-duration: 80s;
        animation-direction: alternate-reverse;
      }
      @keyframes drift {
        from {
          transform: translateX(-1.5rem);
        }
        to {
          transform: translateX(1.5rem);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .cloud {
          animation: none;
        }
      }
      @media (max-width: 560px) {
        .sun {
          width: 4rem;
          height: 4rem;
          top: 1.6rem;
          box-shadow: 0 0 0 0.8rem rgba(255, 236, 160, 0.55);
        }
        .cloud.a {
          display: none;
        }
        .cloud.b {
          right: auto;
          left: 44%;
          top: 0.8rem;
          width: 4.5rem;
        }
      }

      /* ---------- language switch ---------- */
      .lang {
        display: flex;
        gap: 4px;
        padding: 5px;
        border-radius: 999px;
        background: #fff;
        box-shadow: 0 5px 0 var(--shade);
      }
      .lang button {
        min-width: 60px;
        height: 46px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 17px;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
      }
      .lang button[aria-pressed='true'] {
        background: var(--ink);
        color: #fff;
      }

      /* ---------- grass and footer ---------- */
      .hills {
        display: block;
        width: 100%;
        height: clamp(3rem, 9vw, 5.5rem);
      }
      .kf-foot {
        padding: 0.6rem clamp(1rem, 4vw, 2.5rem) calc(1.6rem + env(safe-area-inset-bottom, 0px));
        background: var(--grass);
        color: var(--ink);
        font-size: 0.8125rem;
        line-height: 1.7;
        text-align: center;
      }
      .kf-foot a {
        color: var(--ink);
        text-decoration: none;
        border-bottom: 1px dotted var(--ink);
      }
      .kf-foot a:hover,
      .kf-foot a:focus-visible {
        color: #fff;
        border-bottom-color: #fff;
        background: var(--ink);
        outline: 2px solid var(--ink);
        outline-offset: 0;
      }`;

const SKY = `<div class="sky" aria-hidden="true">
      <div class="sun"></div>
      <svg class="cloud a" viewBox="0 0 120 50"><ellipse cx="60" cy="36" rx="54" ry="14" /><circle cx="42" cy="26" r="17" /><circle cx="68" cy="20" r="20" /><circle cx="90" cy="30" r="13" /></svg>
      <svg class="cloud b" viewBox="0 0 120 50"><ellipse cx="60" cy="36" rx="54" ry="14" /><circle cx="42" cy="26" r="17" /><circle cx="68" cy="20" r="20" /><circle cx="90" cy="30" r="13" /></svg>
    </div>`;

const LANG_SWITCH = `<div class="lang" role="group" aria-label="Language 语言">
          <button type="button" data-set-lang="en" aria-pressed="false">EN</button>
          <button type="button" data-set-lang="zh" aria-pressed="false" lang="zh-CN">中文</button>
        </div>`;

const FOOT = `<svg class="hills" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 46C180 6 330 6 520 34 700 4 930 0 1200 40V80H0z" fill="#B4E3A5" />
      <path d="M0 62C220 30 420 34 640 54 840 30 1030 30 1200 56V80H0z" fill="#8FD46A" />
    </svg>
    <div class="kf-foot">© 2026 Ke Yang 杨珂 · <a rel="me noopener" href="https://ke-the-coder.github.io/yangke.me/" target="_blank">主页 Home</a> · <a rel="me noopener" href="https://www.linkedin.com/in/yangke" target="_blank">LinkedIn</a></div>`;

function page({ titleEn, titleZh, description, iconHref, extraHead = '', style, body }) {
  return `<!doctype html>
<html lang="en" data-title-en="${escape(titleEn)}" data-title-zh="${escape(titleZh)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#C9ECF8" />
    <meta name="description" content="${escape(description)}" />
    ${extraHead}<title>${escape(titleEn)} · ${escape(titleZh)}</title>
    <!-- Generated by scripts/hub.mjs during npm run release. Do not edit by hand. -->
    <link rel="icon" type="image/svg+xml" href="${escape(iconHref)}" />
    ${LANG_SCRIPT}
    <style>
      ${BASE_STYLE}

      ${style}
    </style>
  </head>
  <body>
    ${body}
    ${FOOT}
  </body>
</html>
`;
}

// ------------------------------------------------------------------ the hub

const HUB_STYLE = `.wrap {
        position: relative;
        flex: 1;
        width: 100%;
        max-width: 66rem;
        margin: 0 auto;
        padding: 0 clamp(1rem, 4vw, 2.5rem) 3.5rem;
      }
      header {
        position: relative;
        padding: calc(2.5rem + env(safe-area-inset-top, 0px)) 0 2.25rem;
      }
      header .lang {
        display: inline-flex;
        margin-top: 1.25rem;
      }
      .kicker {
        margin-bottom: 0.35rem;
        color: #1b6fa3;
        font-size: 0.8125rem;
        font-weight: 800;
        letter-spacing: 0.3em;
      }
      h1 {
        font-size: clamp(2.5rem, 8vw, 4.25rem);
        font-weight: 800;
        line-height: 1.15;
        letter-spacing: 0.02em;
      }
      .sub {
        max-width: 26em;
        margin-top: 0.75rem;
        font-size: 1.125rem;
      }

      /* ---------- game cards: the whole card is the link ---------- */
      ul.games {
        position: relative;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
        gap: 1.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* A white frame with a thin outline, so every card stands clear of the pale
         sky whatever its cover colour; the cover sits inside it as a picture. */
      .card {
        --edge: 0 0 0 2px rgba(34, 50, 74, 0.1);
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 8px;
        border-radius: 28px;
        background: #fff;
        color: var(--ink);
        text-decoration: none;
        box-shadow: var(--edge), 0 6px 0 var(--shade);
        touch-action: manipulation;
        transition: transform 0.15s, box-shadow 0.15s;
      }
      .card:hover,
      .card:focus-visible {
        transform: translateY(-3px);
        box-shadow: var(--edge), 0 9px 0 var(--shade);
      }
      .card:active {
        transform: translateY(3px);
        box-shadow: var(--edge), 0 3px 0 var(--shade);
      }
      .cover {
        display: flex;
        align-items: center;
        justify-content: center;
        height: clamp(8.5rem, 24vw, 13rem);
        border-radius: 20px;
        background: var(--cover, var(--sky));
      }
      /* The icon as a sticker: a white rim lifts it off a cover of its own colour. */
      .cover img {
        width: auto;
        height: 62%;
        border-radius: 22%;
        box-shadow: 0 0 0 5px #fff, 0 6px 0 5px rgba(34, 50, 74, 0.16);
      }
      .body {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.4rem;
        padding: 1.2rem 1rem 1.1rem;
      }
      .card h2 {
        font-size: 1.625rem;
        font-weight: 800;
        line-height: 1.25;
      }
      .blurb {
        color: var(--ink-soft);
        font-size: 1rem;
        line-height: 1.6;
      }
      .go {
        display: inline-flex;
        align-self: flex-start;
        align-items: center;
        gap: 0.55rem;
        margin-top: auto;
        padding: 0.6rem 1.5rem 0.6rem 1.25rem;
        border-radius: 999px;
        background: var(--yellow);
        color: var(--ink);
        box-shadow: 0 4px 0 var(--yellow-deep);
        font-size: 1.0625rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        transition: transform 0.15s, box-shadow 0.15s;
      }
      .blurb + .go {
        margin-top: 1rem;
      }
      .go::before {
        content: '';
        border-style: solid;
        border-width: 0.42em 0 0.42em 0.68em;
        border-color: transparent transparent transparent currentColor;
      }
      .card:hover .go {
        transform: translateY(2px);
        box-shadow: 0 2px 0 var(--yellow-deep);
      }
      @media (max-width: 560px) {
        header {
          padding-top: calc(1.25rem + env(safe-area-inset-top, 0px));
          padding-bottom: 1.75rem;
        }
        .card {
          padding: 6px;
          border-radius: 22px;
        }
        .cover {
          border-radius: 16px;
        }
        .body {
          padding: 1rem 0.8rem 1rem;
        }
      }`;

// The cover takes the colour of the game icon's own background.
function coverColour(iconHref) {
  const svg = decodeURIComponent(iconHref.replace(/^data:image\/svg\+xml,/, ''));
  const hex = svg.match(/<rect[^>]*fill='(#[0-9a-fA-F]{6})'/)?.[1];
  return hex ? `${hex}80` : 'var(--sky)'; // 80: half strength over the white card, still clearly the game's colour
}

function card(game) {
  const cover = game.icon
    ? `<div class="cover" style="--cover: ${coverColour(game.icon)}" aria-hidden="true"><img src="${escape(game.icon)}" alt="" /></div>`
    : '';
  return `<li>
          <a class="card" href="${escape(game.slug)}/index.html">
            ${cover}
            <div class="body">
              <h2>${both(escape(game.en), escape(game.zh))}</h2>
              <p class="blurb">${both(escape(game.blurbEn), escape(game.blurbZh))}</p>
              <span class="go" aria-hidden="true">${both('Play', '开始玩')}</span>
            </div>
          </a>
        </li>`;
}

function hubPage(games) {
  const names = games.map((g) => g.en).join(', ');
  const description = `Small games that teach children computer-science ideas: ${names}. 学编程思维的小游戏。`;
  return page({
    titleEn: 'Algorithms for Kids',
    titleZh: '算法小游戏',
    description,
    iconHref: HUB_ICON,
    extraHead: `<meta property="og:title" content="Algorithms for Kids · 算法小游戏" />
    <meta property="og:description" content="${escape(description)}" />
    `,
    style: HUB_STYLE,
    body: `<div class="wrap">
      ${SKY}
      <header>
        <p class="kicker">ALGORITHMS FOR KIDS</p>
        <h1>${both('Pick a game', '选一个游戏')}</h1>
        <p class="sub">${both(
          'Little puzzles that grow big ideas. Open one and play, on a computer, a tablet or a phone.',
          '动动脑筋的小游戏，打开就能玩，电脑、平板、手机都可以。',
        )}</p>
        ${LANG_SWITCH}
      </header>
      <ul class="games">
        ${games.map(card).join('\n        ')}
      </ul>
    </div>`,
  });
}

// ------------------------------------------------------------------ 404

const LOST_STYLE = `main {
        position: relative;
        display: flex;
        flex: 1;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 100%;
        max-width: 34rem;
        margin: 0 auto;
        padding: 3rem clamp(1rem, 4vw, 2rem);
        text-align: center;
      }
      .code {
        color: #fff;
        font-size: clamp(4.5rem, 20vw, 7.5rem);
        font-weight: 800;
        line-height: 1;
        letter-spacing: 0.04em;
        text-shadow: 0 6px 0 rgba(34, 50, 74, 0.16);
      }
      .boat {
        display: block;
        width: 9rem;
        margin: 0.5rem 0 1.25rem;
      }
      h1 {
        margin-bottom: 0.6rem;
        font-size: clamp(1.5rem, 5vw, 2rem);
        font-weight: 800;
        line-height: 1.3;
      }
      a.home {
        display: inline-flex;
        align-items: center;
        margin-top: 1.75rem;
        padding: 0.65rem 1.6rem;
        border-radius: 999px;
        background: var(--yellow);
        color: var(--ink);
        box-shadow: 0 4px 0 var(--yellow-deep);
        font-size: 1.0625rem;
        font-weight: 800;
        text-decoration: none;
        transition: transform 0.15s, box-shadow 0.15s;
      }
      a.home:hover {
        transform: translateY(2px);
        box-shadow: 0 2px 0 var(--yellow-deep);
      }
      .lang {
        margin-top: 1.5rem;
      }`;

function lostPage() {
  return page({
    titleEn: 'Page not found',
    titleZh: '找不到这一页',
    description: 'This page does not exist. 这一页找不到了。',
    iconHref: LOST_ICON,
    extraHead: `<meta name="robots" content="noindex" />
    `,
    style: LOST_STYLE,
    // The host serves this page at any wrong address, at any depth, so the
    // way home is the site root, "/". That link only works on the live site.
    body: `${SKY}
    <main>
      <div class="code" aria-hidden="true">404</div>
      <svg class="boat" viewBox="0 0 120 50" aria-hidden="true" focusable="false">
        <ellipse cx="60" cy="42" rx="59" ry="6.5" fill="#58B7E8" />
        <path d="M16 20h88c-3 16-14 24-30 24H46c-16 0-27-8-30-24z" fill="#C97B3F" />
        <path d="M22 30h76" stroke="#A9683A" stroke-width="1.5" stroke-linecap="round" />
        <rect x="12" y="15" width="96" height="8" rx="4" fill="#E5A261" />
        <path d="M6 43q2.5-2.5 5 0t5 0M104 43q2.5-2.5 5 0t5 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" />
      </svg>
      <h1>${both('This page isn’t here', '这一页找不到了')}</h1>
      <p>${both(
        'The boat has rowed somewhere with no games. Maybe the address has a typo.',
        '小船划到了没有游戏的地方。可能是地址打错了。',
      )}</p>
      <a class="home" href="/">${both('Back to the games', '回到小游戏')}</a>
      ${LANG_SWITCH}
    </main>`,
  });
}

export function writeHub(slugs) {
  const games = slugs.map(readGame);
  writeFileSync('play/index.html', hubPage(games));
  writeFileSync('play/404.html', lostPage());
  console.log(`play/index.html and play/404.html: hub for ${slugs.join(', ')}`);
}

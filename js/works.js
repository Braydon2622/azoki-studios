/* ============================================================================
   Everything azokistudios.com says lives in this file. Edit it, save it, then run

       node tools/build.js

   and every page, list, count and the sitemap is written again.
   A plain guide with a copy and paste entry: docs/ADDING-A-PROJECT.md

   THE RULES
   - A project needs five things: id, title, kind, line, stage. Everything else is
     optional. Leave a field out and that part of the page does not appear.
   - Never type a count ("eight projects"). The build counts for you.
   - Text people read has no dashes used as pauses. Use a full stop, comma or colon.
   - Addresses on this site start with / for pages ("/codesea/"). Pictures and videos
     start with "assets/". Other sites start with https://
   - Projects that may not be named in public yet go in js/works.private.js, never here.

   THE FIELDS OF A PROJECT
   id         short name, small letters, used in the address: azokistudios.com/<id>/
   title      its name
   kind       two or three words: "Live wallpaper"
   line       one sentence a stranger can picture
   stage      'out' or 'bench'. Change it and the project moves by itself.
   status     a few words when 'out' or 'bench' is not the whole truth
   bench      an 'out' project that is still being worked on: one line. It then shows in
              the main list AND on the bench.
   feature    1, 2, 3 ... gives it a big place on the home page, in that order. The others share
              one row. (A wallpaper that already runs in the gallery at the top gets a short
              card under it, so nothing is shown twice at full size)
   solved     the home page line: what was hard and what came out of it, in plain words
              somebody understands without reading the case study
   landing    true when a hand made product page already lives in its folder. The build
              leaves that page alone and puts the case study at /<id>/making/
   date       first release, 'YYYY-MM-DD'.   updated: last release
   version    '2.3.0'
   platform   a list: ['Windows 10 and 11', 'macOS 13 or newer']
   price      'Free'
   accent     one colour, taken from the product itself
   cover      the main picture
   lead       one or two short paragraphs about it (text, or a list of texts)
   live       a wallpaper that can run in the page: { engine, first, scenes }
              engine is realm, sea or reef, scene ids are the ones live/stage.js knows
              inline (reef only): a sentence or two. The lagoon then runs in the home page itself
   light      the colour the monitor throws on the room at the top of the page.
              Left out, it is read from the picture
   embed      another site that can run in a frame: { url, title, w, h, note, still }
   walkers    creatures that walk along the edge of the page: their names, with a strip of
              frames for each in assets/gremlets/
   media      loops: { src, poster, w, h, secs, caption, alt }
   stills     pictures: { src, w, h, alt, caption, pixel }   pixel: true keeps pixel art sharp
   stats      [number, what it means]
   groups     { title, items: [[name, text], ...] }
   downloads  files on this site: { os: 'Mac' or 'Windows', url }
   links      get, demo, source, product: { label, url }   (a plain address works too)
              hold: 'why' on a link keeps it off the site until you take the hold away
   notes      small print: a list of texts
   case       the case study, see below

   THE FIELDS OF A CASE STUDY (all optional, blocks appear in this order)
   title      what you found out, not the topic
   result     one line
   role, tools (a list), status
   problem    text, or a list of paragraphs
   hard       { title, broke, fix, proof, labels }   broke, fix: text or a list of paragraphs.
              Their headings are "What broke" and "What fixed it". Nothing really broke? Give
              your own two in labels: ['What makes it hard', 'How it works now']
   figure     { id, do, still, home }   id: a working figure in js/figures. do: what the visitor
              should try. still: the picture shown when scripts are off. home: true puts the same
              figure in the project's place on the home page
   compare    { before, after, alt, caption }   two pictures of the same size with a divider
   steps      [label, one line], in order. The build draws the diagram.
   code       { title, lang, file, url, note, text }   real code, copied, never tidied up
   also       a second short story: { title, text }
   cut        what was thrown away and why
   proof      a list of things anyone can check
   ai         one honest line about what AI did
   next       what is next
   ============================================================================ */
window.AZOKI = {

  /* where email sign ups are sent (through formsubmit.co) */
  signupTo: 'hello@azokistudios.com',

  studio: {
    name: 'Azoki Studios',
    line: 'Worlds that live behind your icons.',
    about: 'One person making live wallpapers, small games and other things for the screen you look at all day.'
  },

  /* ---------- who made this ---------- */
  person: {
    name: 'Braydon Hart',
    role: 'Creative technologist',
    place: 'Metro Detroit',
    availability: 'Open to creative technologist work, remote or in Metro Detroit.',
    line: 'I make software, characters and objects that people actually use.',
    about: [
      'I am a loan officer in Metro Detroit who builds software and ships it: live wallpapers, desktop creatures, a glass thing that eats words, and one vinyl figure.',
      'I am looking for creative technologist work, where I can make things people want to play with and make AI useful for a team.'
    ],
    how: 'I set the idea, the look and the rules, and I decide what gets thrown away. I build with Claude Code, and most project pages say what it did.',
    email: 'hello@azokistudios.com',
    photo: { src: 'assets/braydon.jpg', w: 480, h: 480, alt: 'Braydon Hart, smiling, in a light blue shirt', round: true },
    links: {
      /* The PDF still says other things than this site: Director to the present day, wallpapers on sale, 68 creatures,
         228 tests. Update it, then delete the hold and every Resume button comes back. Until then /hire/ prints as one. */
      resume: { label: 'Resume (PDF)', url: 'https://braydonhartai.com/Braydon-Hart-Creative-Resume.pdf', hold: 'the PDF is older than this page' },
      linkedin: { label: 'LinkedIn', url: 'https://www.linkedin.com/in/braydon-hart-392336209/' },
      github: { label: 'GitHub', url: 'https://github.com/Braydon2622' },
      portfolio: { label: 'Personal portfolio', url: 'https://braydonhartai.com' },
      itch: { label: 'itch.io', url: 'https://braydon262.itch.io' }
    }
  },

  /* ---------- the home page: one line under the heading of the work ---------- */
  home: {
    work: 'For each of these I set the idea, the look and the rules, and decided what to cut.'
  },

  /* ---------- the /hire/ page ---------- */
  hire: {
    title: 'I build the thing everyone keeps describing in meetings.',
    line: 'Bring me an idea that is hard to explain in a slide. I will turn it into something people can touch, then finish it.',
    /* each offer names its evidence: project ids from below, or an outside page */
    offers: [
      {
        title: 'Working prototypes of odd ideas',
        text: 'An ocean made of text. A village that moves out of the way of your files. I take a strange sentence and build the version you can click, so everyone can argue about the real thing.',
        evidence: ['codesea', 'hearthside']
      },
      {
        title: 'Real time graphics for the desktop and the browser',
        text: 'Shaders, creature movement, light and weather, in a browser or a desktop app. On Hearthside I measured every step and cut the CPU use by about half, on my own laptop.',
        evidence: ['hearthside', 'coderealm', 'desktop-reef']
      },
      {
        title: 'Characters and small products, finished',
        text: 'Design, app, installer, store page and the boring parts in between. Gremlets is a signed Mac app with fifty characters I designed.',
        evidence: ['gremlets', 'winterville']
      },
      {
        title: 'AI tools that people actually used',
        text: 'I built a text message coach that all nine loan officers on the team I led used every day. Then I built a call coach that suggests the next line. It is tested on 45 practice calls and has not been used on a real one yet. The tests are public.',
        evidence: [
          { label: 'Sales Text Cheat Code', url: 'https://braydonhartai.com/#text-coach' },
          { label: 'Sales Call Cheat Code on GitHub', url: 'https://github.com/Braydon2622/sales-cheat-code-live' }
        ]
      }
    ],
    cases: ['coderealm', 'gremlets', 'hearthside'],   /* the three to read first */
    history: [
      { when: '2026 to now', what: 'Azoki Studios', text: 'My one person studio. I design, build and release everything on this site.' },
      { when: '2026 to now', what: 'Loan officer', text: 'Explaining complicated things to people who are making a big decision, with a deadline.' },
      { when: '2024 to 2026', what: 'Director', text: 'Led nine licensed loan officers through 434 closed loans, and trained them on the AI tools I built until all nine used them.' },
      { when: '2022 to 2024', what: 'Loan officer', text: 'Top closer in the company in 2023. 84 loans in under two years.' },
      { when: '2022 to 2024', what: 'Physical products', text: 'Drew a character, modeled it in Blender, designed the box and had it made by a factory. No AI touched it.' }
    ],
    straight: 'I did all of this around a day job in lending. I would like it to be the day job.',
    tools: [
      ['Graphics', ['WebGL2', 'GLSL', 'JavaScript', 'Web Audio']],
      ['Apps', ['Rust', 'Tauri', 'Swift', 'AppKit', 'TypeScript']],
      ['AI', ['Claude Code', 'Claude API', 'n8n']],
      ['Objects', ['Blender', '3D printing', 'packaging', 'working with a factory']]
    ],
    learning: 'Learning now: ESP32 boards, for small objects with screens and lights.'
  },

  /* ---------- the shop, on its own site ---------- */
  shop: {
    title: 'Some of it is real enough to put on a shelf.',
    line: 'Azoki Market sells two things: a vinyl figure and nine posters made of letters.',
    url: 'https://azokimarket.com',
    items: [
      {
        title: 'The Tangerine figure', price: '$9.99', shipping: 'plus $6.99 US shipping',
        text: 'Vinyl, boxed, from an edition of 500.', url: 'https://azokimarket.com/product.html?id=tangerine-figure',
        image: { src: 'assets/shop-figure.jpg', w: 839, h: 1100, alt: 'The vinyl figure held up in a hand in a garden: green hair, pale shirt, a small tangerine in one hand' }
      },
      {
        title: 'ASCII posters', price: 'from $34', shipping: 'free US shipping',
        text: 'The Great Wave, Starry Night and seven more, drawn in type with Coded Lens.', url: 'https://azokimarket.com/#posters',
        image: { src: 'assets/codedlens-wave.jpg', w: 1000, h: 750, alt: 'The Great Wave redrawn in thousands of colored letters' }
      }
    ]
  },

  /* ============================================================================
     THE PROJECTS. Featured ones use their feature number, the rest keep this order.
     ============================================================================ */
  works: [

    /* ------------------------------------------------------------ Code Realm */
    {
      id: 'coderealm',
      title: 'Code Realm',
      kind: 'Live wallpaper',
      line: 'Ten paintings that move behind your desktop icons, drawn live in colored letters.',
      solved: 'Moving letters flicker. Each one now keeps its place until another fits clearly better.',
      stage: 'out',
      feature: 1,
      landing: true,
      date: '2026-11-23', updated: '2026-12-30',
      version: '2.3.0',
      platform: ['Windows 10 and 11', 'macOS 11 or newer, Apple silicon'],
      price: 'Free',
      accent: '#c9ab5c',   /* lamp light, The Lantern Road */
      cover: { src: 'assets/coderealm-high-pass.jpg', w: 1600, h: 900, alt: 'The High Pass: a rider on a black horse in the snow, facing a dragon that breathes fire, all drawn in letters' },
      lead: [
        'Ten scenes, from a knight kneeling in wildflowers to a pirate captain firing on a burning ship. Each one began as a painting made with AI assistance, was traced by hand, and is redrawn many times a second in colored letters.',
        'The light follows your clock, the wind follows your mouse, and now and then a storm rolls in.'
      ],
      live: {
        engine: 'realm', first: 'high-pass',
        scenes: [
          { id: 'high-pass', title: 'The High Pass', line: 'A dragon wakes above the snow. One rider keeps going.', still: 'assets/coderealm-high-pass.jpg', thumb: 'assets/thumbs/coderealm-high-pass.jpg', hour: 23.6, weather: 'clear' },
          { id: 'white-stag', title: 'The White Stag', line: 'Something bright steps out of the dark forest.', still: 'assets/coderealm-white-stag.jpg', thumb: 'assets/thumbs/coderealm-white-stag.jpg', hour: 1.5, weather: 'clear' },
          { id: 'broadside', title: 'The Broadside', line: 'Cannon smoke, torn sails and a captain who is winning.', still: 'assets/coderealm-broadside.jpg', thumb: 'assets/thumbs/coderealm-broadside.jpg', hour: 17, weather: 'clear' },
          { id: 'vigil', title: 'The Vigil', line: 'A knight kneels in a field of flowers and waits.', still: 'assets/coderealm-vigil.jpg', thumb: 'assets/thumbs/coderealm-vigil.jpg', hour: 16.9, weather: 'clear' },
          { id: 'wanderer', title: 'The Wanderer', line: 'Wind in the long grass, a red tree, the road ahead.', still: 'assets/coderealm-wanderer.jpg', thumb: 'assets/thumbs/coderealm-wanderer.jpg', hour: 18.9, weather: 'clear' },
          { id: 'caravan-road', title: 'The Caravan Road', line: 'The sun goes down behind the river city.', still: 'assets/coderealm-caravan-road.jpg', thumb: 'assets/thumbs/coderealm-caravan-road.jpg', hour: 18, weather: 'clear' },
          { id: 'lantern-road', title: 'The Lantern Road', line: 'Rain on the cobbles and a light in every window.', still: 'assets/coderealm-lantern-road.jpg', thumb: 'assets/thumbs/coderealm-lantern-road.jpg', hour: 19.7, weather: 'rain' },
          { id: 'last-watch', title: 'The Last Watch', line: 'An archer, a fire and a whole valley to guard.', still: 'assets/coderealm-last-watch.jpg', thumb: 'assets/thumbs/coderealm-last-watch.jpg', hour: 20.9, weather: 'cloudy' },
          { id: 'landfall', title: 'The Landfall', line: 'Red sails come up the fjord.', still: 'assets/coderealm-landfall.jpg', thumb: 'assets/thumbs/coderealm-landfall.jpg', hour: 10, weather: 'clear' },
          { id: 'last-stand', title: 'The Last Stand', line: 'Morning after the battle. One flag is still up.', still: 'assets/coderealm-last-stand.jpg', thumb: 'assets/thumbs/coderealm-last-stand.jpg', hour: 6.9, weather: 'cloudy' }
        ]
      },
      media: [
        { src: 'assets/loops/coderealm-high-pass.mp4', poster: 'assets/loops/coderealm-high-pass.jpg', w: 1280, h: 720, secs: 8, caption: 'The High Pass', alt: 'Snow blows past a rider while a dragon on the rocks breathes fire, drawn in letters' },
        { src: 'assets/loops/coderealm-white-stag.mp4', poster: 'assets/loops/coderealm-white-stag.jpg', w: 1280, h: 720, secs: 8, caption: 'The White Stag', alt: 'A glowing stag stands on a rock in a dark forest, drawn in letters' }
      ],
      stats: [
        ['10', 'scenes, each with its own hour and weather'],
        ['34,560', 'letters on a 1080p screen, at 10 pixel type'],
        ['6', 'points of paint each letter is matched against'],
        ['30', 'frames a second is what it aims for']
      ],
      groups: [
        { title: 'Made to live on your desktop', items: [
          ['Everything moves', 'Figures breathe, turn and shift their weight. Banners, cloaks and sails ripple. Fires flicker, cannons fire, waterfalls run, ships ride the swell.'],
          ['It follows your day', 'The light changes with the real clock, from dawn to noon to dusk to night, or you can pick the hour yourself.'],
          ['It stays out of your way', 'It sits behind your icons and never takes a click. It stops drawing when a window covers the desktop, and slows down on battery.'],
          ['Yours to direct', 'Scene, time of day, weather, how much everything moves, letter size, mirrored or not, with people or without.']
        ]}
      ],
      downloads: [
        { os: 'Mac', url: '/download/Code-Realm-Mac.zip' },
        { os: 'Windows', url: '/download/Code-Realm-Windows.zip' }
      ],
      links: {
        product: { label: 'See Code Realm running', url: '/coderealm/' },
        get: { label: 'Get Code Realm free', url: '/coderealm/#get' }
      },
      notes: [
        'Windows 10 or 11, or a Mac with Apple silicon and macOS 11 or newer. No account and no installer: unzip it and open it.',
        'The Mac app is signed and notarized by Apple. The Windows app has no paid certificate, so the first time Windows may say it protected your PC. Click More info, then Run anyway.'
      ],
      case: {
        title: 'The right letter is the one with the right shape',
        result: 'Ten moving paintings drawn in live text, out and free for Windows and Mac, and running in your browser on this site.',
        role: 'Designed, directed and shipped by me, built with Claude Code',
        tools: ['WebGL2', 'GLSL', 'JavaScript', 'Rust', 'Tauri'],
        problem: 'A painting made of letters has a habit of turning into gray noise. Make it move and the noise starts to crawl. I wanted a knight you can recognize from across the room, and a page of type when you lean in, and I wanted both while the grass was blowing.',
        hard: {
          title: 'Letters flickered until each one had to be clearly beaten',
          broke: [
            'The usual way to draw with text is to line letters up from light to heavy, then give each spot the one with the right amount of ink. That works for fog. It does not work for a sword. The blade and the sky behind it are both fairly bright, so the edge between them melts.',
            'Then things move. Two letters score almost the same, and the spot flips between them many times a second. The whole picture itches.'
          ],
          fix: [
            'So every letter is measured once, in six zones: how much ink falls in the top left, the top right, and so on down. Each spot on the screen takes six samples of the scene in the same places and looks for the letter whose six numbers sit closest. Where there is an edge, the samples are stretched to full contrast first, so the edge becomes a slash or a bar instead of a mid gray blob.',
            'The itch needed a different fix: a little stubbornness. Each spot remembers its last letter and keeps it unless another one is better by a clear margin. A few are allowed to change their mind anyway, on purpose, so the picture still feels typed and not printed.'
          ],
          proof: 'On a 1080p screen with 10 pixel type that is 34,560 spots, choosing from 148 letters and symbols.'
        },
        figure: {
          id: 'letter-match',
          do: 'Drag the divider: brightness only on one side, shape on the other. Then switch off Hold on to letters and watch the edges itch.',
          still: 'assets/coderealm-high-pass.jpg'
        },
        steps: [
          ['Paint', 'A painting made with AI assistance, split into background and figure.'],
          ['Trace', 'What is sky, grass, cloth, water or flame: 266 shapes across the ten scenes.'],
          ['Bend', 'Skies slide, grass leans, chests breathe. Hour, weather and your mouse add light.'],
          ['Sample', 'Six points of the moving picture for every letter on the screen.'],
          ['Match', 'The letter with the nearest shape wins. The old one stays unless it is clearly beaten.'],
          ['Print', 'Each letter gets its own ink and paper color, a trace of the fine paint and some glow.']
        ],
        code: {
          title: 'Choosing a letter, and being stubborn about it',
          lang: 'glsl',
          file: 'live/realm.js, lines 46 to 56',
          url: '/live/realm.js',
          note: 'It runs once for every spot on the screen. T holds the six samples, a and b hold the six measurements of letter k. The last line is the stubborn part: prev keeps its place unless the best new letter wins by more than uHold.',
          text: String.raw`  for(int k=0;k<n;k++){
    vec4 a = texelFetch(uSig, ivec2(k,0),0), b = texelFetch(uSig, ivec2(k,1),0);
    int mask = int(floor(b.a*255.+.5));
    if((mask & bit)==0 && (edge<.5 || (mask&1)==0 || mat>5)) continue;
    vec3 e0 = vec3(T[0],T[1],T[2])-a.rgb, e1 = vec3(T[3],T[4],T[5])-b.rgb;
    float e = dot(e0,e0)+dot(e1,e1);
    e += h31(vec3(cell, float(k)+turn))*mix(uVary,uVary*.07,edge);
    if(k==prev){ pe = e; pc = a.a; }
    if(e<best){ best = e; bi = k; bc = a.a; }
  }
  if(pe < best + uHold){ bi = prev; bc = pc; }`
        },
        proof: [
          'The scenes on this site are the real wallpaper, running in your browser.',
          'Ten scenes hold 266 traced shapes, 46 moving parts and 47 lamps. In The High Pass, each dragon wing and the horse\'s head move on their own.',
          'Each download is about 5 MB, paintings included.'
        ],
        ai: 'The ten paintings were made with AI assistance. What is sky, cloth or flame was traced by hand, and the movement, light, weather and letters are all code. I built it with Claude Code.'
      }
    },

    /* ------------------------------------------------------------ Code Sea */
    {
      id: 'codesea',
      title: 'Code Sea',
      kind: 'Live wallpaper',
      line: 'A living ocean behind your desktop icons, drawn entirely in text.',
      solved: 'A whale made of letters looks flat. So every letter blocks the light, and the whale casts a shadow on the reef.',
      stage: 'out',
      feature: 2,
      landing: true,
      date: '2026-11-20', updated: '2026-12-30',
      version: '2.3.0',
      platform: ['Windows 10 and 11', 'macOS 11 or newer, Apple silicon'],
      price: 'Free',
      accent: '#a9bcdc',   /* the whale's back in the sun */
      cover: { src: 'assets/sea-whale.jpg', w: 1600, h: 900, alt: 'A humpback whale built from letters and symbols rises past the screen in shafts of light' },
      lead: 'Every creature in this sea is a 3D shape drawn out of text characters while you watch. It lives behind your desktop icons, keeps the real time of day, and pays attention to your mouse.',
      live: {
        engine: 'sea', first: 'school',
        scenes: [
          { id: 'school', title: 'The school', line: 'A great white shark cuts through a whole school of fish.', still: 'assets/sea-school.jpg', thumb: 'assets/thumbs/sea-school.jpg', hour: 12 },
          { id: 'whale', title: 'The whale', line: 'A humpback rises past your icons.', still: 'assets/sea-whale.jpg', thumb: 'assets/thumbs/sea-whale.jpg', hour: 12 },
          { id: 'bloom', title: 'Jelly bloom', line: 'Jellyfish drift up and light the water.', still: 'assets/sea-bloom.jpg', thumb: 'assets/thumbs/sea-bloom.jpg', hour: 12 },
          { id: 'deep', title: 'The deep', line: 'No sunlight, a giant squid, small lights far off.', still: 'assets/sea-deep.jpg', thumb: 'assets/thumbs/sea-deep.jpg', hour: 12 },
          { id: 'open', title: 'Open water', line: 'Reef fish, a turtle, a manta ray going past.', still: 'assets/sea-open.jpg', thumb: 'assets/thumbs/sea-open.jpg', hour: 12 }
        ]
      },
      media: [
        { src: 'assets/loops/codesea-whale.mp4', poster: 'assets/loops/codesea-whale.jpg', w: 1280, h: 720, secs: 8, caption: 'The whale', alt: 'A whale made of letters rises through shafts of light' },
        { src: 'assets/loops/codesea-school.mp4', poster: 'assets/loops/codesea-school.jpg', w: 1280, h: 720, secs: 8, caption: 'The school', alt: 'A shark made of letters swims in from the left over a coral garden' }
      ],
      stills: [
        { src: 'assets/codesea-school-shark-day.jpg', w: 1600, h: 900, alt: 'A great white shark swimming between desktop icons', caption: 'The great white, with desktop icons in the way' },
        { src: 'assets/codesea-bloom-day.jpg', w: 1600, h: 900, alt: 'Tall glowing jellyfish rising behind desktop icons', caption: 'Jelly bloom' },
        { src: 'assets/codesea-deep-night.jpg', w: 1600, h: 900, alt: 'A red giant squid in dark water', caption: 'The deep, at night' },
        { src: 'assets/codesea-dolphins-night.jpg', w: 1600, h: 900, alt: 'Four dolphins crossing a dark sea', caption: 'Dolphins at night' }
      ],
      stats: [
        ['18,000+', 'characters on a 1080p screen'],
        ['460', 'fish in the big school'],
        ['5', 'waves of life, about six minutes to see them all'],
        ['0', 'sound files: the hum, bubbles and whale song are made by code']
      ],
      groups: [
        { title: 'The sea comes in waves', items: [
          ['Open water', 'Reef fish, a sea turtle, a manta ray gliding past, a hammerhead, and now and then a visiting school of yellow tangs, barracuda or blue fusiliers.'],
          ['The school', 'Hundreds of fish pour in and flow in figure eights, flashing silver as they turn, while a great white hunts through them.'],
          ['Jelly bloom', 'Jellyfish of every size rise out of the deep.'],
          ['The deep', 'The light fades, the plankton glows, a giant squid rises and an anglerfish dangles its lure.'],
          ['The whale', 'A humpback blows a ring of bubbles round the bait ball, then rises from the dark and gulps through it. It also comes at the top of every hour.']
        ]},
        { title: 'It plays with your mouse', items: [
          ['Feed them', 'Rest the cursor over open water and food drifts down. The fish come to eat.'],
          ['Scatter them', 'Move it through a school and they bolt, then form up again.'],
          ['Get hunted', 'Hold still near the great white and it stalks the cursor and lunges.'],
          ['Hear a song', 'Rest it by the whale\'s eye and it sings.'],
          ['And the rest', 'The turtle circles it, dolphins blow bubble rings at it, the squid flashes its colors and the barracuda just stare.']
        ]},
        { title: 'Made to live on your desktop', items: [
          ['Every monitor', 'Each screen gets its own sea, grown from its own seed, so no two are twins.'],
          ['Quiet when covered', 'It pauses when a window covers the desktop, and slows down on battery.'],
          ['Your icons', 'It sits behind them and never takes a click. On Windows the fish steer around them. On a Mac they swim behind.'],
          ['Yours to direct', 'Switch any animal on or off, skip ahead, feed the fish or jump to any scene.']
        ]}
      ],
      downloads: [
        { os: 'Mac', url: '/download/Code-Sea-Mac.zip' },
        { os: 'Windows', url: '/download/Code-Sea-Windows.zip' }
      ],
      links: {
        product: { label: 'Dive in', url: '/codesea/' },
        get: { label: 'Get Code Sea free', url: '/codesea/#get' }
      },
      notes: [
        'Windows 10 or 11, or a Mac with Apple silicon and macOS 11 or newer. No account and no installer: unzip it and open it.',
        'The Mac app is signed and notarized by Apple. The Windows app has no paid certificate, so the first time Windows may say it protected your PC. Click More info, then Run anyway.'
      ],
      case: {
        title: 'Letters look solid once they block the light',
        result: 'A 3D ocean drawn in nothing but text, out and free for Windows and Mac, in a 2 MB download.',
        role: 'Designed, directed and shipped by me, built with Claude Code',
        tools: ['JavaScript', 'WebGL2', 'GLSL', 'Web Audio', 'Rust', 'Tauri'],
        problem: 'An ocean made of text is mostly darkness with some punctuation in it. I wanted animals with weight: a humpback that fills the screen and reads as a body, not as a spilled keyboard. Every part of it has to be one character in one box of a grid.',
        hard: {
          title: 'A whale made of letters starts out flat',
          labels: ['What makes it hard', 'How it works now'],
          broke: [
            'Each animal is a 3D shape broken into points, and the points fall into the grid. When the whale comes through that is up to 53,290 points in one frame. It puts letters in the right places and gives you a sticker of a whale.',
            'Two things are missing. The outline is a mess, because a box can hold only one letter and the line runs through it at any angle. Averaging the angles makes it worse: a line going left and a line going right are the same line, but add them up and they cancel to nothing. And text does not cast shadows.'
          ],
          fix: [
            'For the outline, every direction is doubled before it is added and halved after. Left and right now agree, so the box knows which way its line runs and picks a dash, a bar or a slash. Boxes inside the body take a letter tied to the skin, so the pattern swims with the animal.',
            'For the shadow, the light treats letters as solid. Every box walks up its own ray of sun, looks at twelve boxes on the way, and gets darker for each one that is full. Now the whale swims over the reef and the reef goes dim. That dark patch is what gives it weight.'
          ],
          proof: 'It runs live on this site. Send the whale through and watch the sunlight under it.'
        },
        figure: {
          id: 'letter-shadows',
          do: 'Drag the whale across the light. Then switch the shadows off, and see how fast it goes flat again.',
          still: 'assets/sea-whale.jpg'
        },
        steps: [
          ['Direct', 'A director picks the next wave of life: five of them, about six minutes in all.'],
          ['Swim', 'Fish school, hunt, and run from your cursor.'],
          ['Break up', 'Each 3D animal becomes points, sorted by depth.'],
          ['Drop', 'Points land in the boxes of a letter grid.'],
          ['Pick', 'Each box chooses a letter: outline, edge or inside.'],
          ['Light', 'Sun shafts, ripples of light and shadows, worked out box by box.'],
          ['Print', 'A little glow, then the letters are drawn.']
        ],
        code: {
          title: 'Asking every letter how much sun it gets',
          lang: 'glsl',
          file: 'live/sea.js, lines 15 to 28',
          url: '/live/sea.js',
          note: 'c is one box of the grid. The loop on the second line walks up the ray of sun, two rows at a time, and body() says whether something solid is in the way. sh is what is left of the light.',
          text: String.raw`  // how much of the sun still gets here: walk up the shaft and see what is in the way
  float sh = 1.; float stepX = uSlant*uCellPx.y/uCellPx.x; for(int i=2;i<26;i+=2){ float n = float(i); if(c.y-i<0) break; sh *= 1.-.17*body(c+ivec2(int(n*stepX), -i)); }
  float b = shafts(cp,y)*uRayK, open = mix(1., sh, .9);
  float solid = body(c);
  vec3 col = g.rgb;
  if(k>.5 && g.a>.5){
    float up = 1.-.5*(body(c+ivec2(0,-1))+body(c+ivec2(0,-2))), deep = exp(-y*1.5), big = solid;
    if(k<1.5) col *= 1.42; float caus = ridge(cp*vec2(.018,.026)+vec2(float(c.y)*.0,0.))*deep*uRayK;
    float l = dot(col, vec3(.3,.55,.15));
    // light from above: on the back, in the shafts, and dancing
    col *= 1.+big*(up*.34*deep*(.35+uRayK)+caus*.85*(.35+.65*up)+b*.95*open)+(1.-big)*(b*.75*open+caus*.45);
    col += big*uRayCol*(up*.05+caus*.10)*l*uRayK;
    col *= mix(1., .80+.20*open, big*.0+step(.5,k)*step(k,1.5));
  }`
        },
        proof: [
          'The sea on this site is the real wallpaper, running in your browser.',
          'It ships without a single picture of a fish. The animals are shapes built in code.',
          'It is the smallest of my wallpapers: the Windows download is 2 MB.'
        ],
        ai: 'No painted or generated art in this one. The animals, light and sound are code, and I built it with Claude Code.'
      }
    },

    /* ------------------------------------------------------------ Desktop Reef */
    {
      id: 'desktop-reef',
      title: 'Desktop Reef',
      kind: 'Live wallpaper',
      line: 'A tropical lagoon that grows around your desktop icons.',
      solved: 'Lighting the whole sea floor is too much work for one frame. It is redone in ten strips, one per frame, and the fish keep swimming.',
      stage: 'out',
      feature: 3,
      landing: true,
      date: '2026-11-23', updated: '2026-12-30',
      version: '2.1.0',
      platform: ['Windows 10 and 11', 'macOS 11 or newer, Apple silicon'],
      price: 'Free',
      accent: '#88eadc',   /* shallow water at midday */
      cover: { src: 'assets/reef-wide.jpg', w: 1920, h: 1080, alt: 'A bright lagoon from above, with desktop icons on two sandy islands and a whale shark passing between them' },
      lead: 'The bright one. A shallow lagoon seen from above, where your icons sit on islands of sand and coral grows in the water between them. Fish, turtles, rays and sharks live around it, and whale sharks pass through.',
      live: {
        engine: 'reef', first: 'day',
        inline: 'This is the real wallpaper, running on this page. Drag an icon and the beach moves with it. Drop one in the whirlpool and it is gone.',
        scenes: [
          { id: 'day', title: 'Midday', line: 'A whale shark passes between the islands.', still: 'assets/reef-wide.jpg' },
          { id: 'gold', title: 'Golden hour', line: 'Long shadows and warm sand.', still: 'assets/reef-gold.jpg' },
          { id: 'night', title: 'Night', line: 'The coral glows and the lighthouse turns.', still: 'assets/reef-night.jpg' },
          { id: 'storm', title: 'Storm', line: 'Gray water and rain on the lagoon.', still: 'assets/reef-storm.jpg' }
        ]
      },
      stills: [
        { src: 'assets/reef-gold.jpg', w: 1920, h: 1080, alt: 'The lagoon in warm evening light', caption: 'Golden hour' },
        { src: 'assets/reef-night.jpg', w: 1920, h: 1080, alt: 'The lagoon at night with glowing coral and a lighthouse beam', caption: 'Night: the coral glows and the lighthouse turns' },
        { src: 'assets/reef-storm.jpg', w: 1920, h: 1080, alt: 'The lagoon under gray rain', caption: 'A storm' }
      ],
      stats: [
        ['24', 'hours of light, following your clock'],
        ['10', 'strips the sunlight is redrawn in'],
        ['1', 'thing it ever sends: a weather lookup'],
        ['30', 'frames a second is what it aims for']
      ],
      groups: [
        { title: 'Your files shape the island', items: [
          ['Islands under your icons', 'Every icon sits on sand and the reef grows around it. Move an icon and the beach moves too.'],
          ['The reef', 'New in 2.1: a natural look with plate, brain and branching corals.'],
          ['Sizes', 'In 2.1, the sea animals are close to real-life size next to each other.'],
          ['Weather control', 'Switch between live, clear, rain and storm: from the desktop on Windows, or the menu bar icon on a Mac.'],
          ['The tide', 'The fuller your disk, the higher the sea.'],
          ['The whirlpool', 'On Windows, drag a file into it and the file goes to the Recycle Bin.']
        ]},
        { title: 'The rest of the lagoon', items: [
          ['Life in the water', 'Fish, sharks, turtles and people in boats. Click an animal to find out what it is.'],
          ['Real weather', 'Clouds, rain and wind where you are, from open-meteo.com. That lookup is the only thing it ever sends.'],
          ['Your work comes first', 'It stops when a window covers the desktop.']
        ]}
      ],
      downloads: [
        { os: 'Mac', url: '/download/Desktop-Reef-Mac.zip' },
        { os: 'Windows', url: '/download/Desktop-Reef-Windows.zip' }
      ],
      links: {
        product: { label: 'Wade in', url: '/desktop-reef/' },
        get: { label: 'Get Desktop Reef free', url: '/desktop-reef/#get' }
      },
      notes: [
        'Windows 10 or 11, or a Mac with Apple silicon and macOS 11 or newer. No account and no installer: unzip it and open it.',
        'On a Mac the system keeps drawing your icons itself: switch on Islands under my icons and sand rises under them. The whirlpool bin is Windows only.',
        'The Windows app has no paid certificate, so the first time Windows may say it protected your PC. Click More info, then Run anyway.'
      ],
      case: {
        title: 'The sun is slow, so the light can be late',
        result: 'A lagoon that rebuilds itself around your files and follows the sun all day, out and free for Windows and Mac.',
        role: 'Designed, directed and shipped by me, built with Claude Code',
        tools: ['WebGL2', 'GLSL', 'JavaScript', 'Rust', 'Tauri'],
        problem: 'Most wallpapers would look the same on anybody\'s computer. I wanted one that is about yours, where the mess on your desktop is the map. That means the whole sea floor has to be rebuilt when you move an icon, and lit again every time the sun moves, which is always.',
        hard: {
          title: 'Lighting the whole sea floor at once stops the fish',
          broke: [
            'Your icons become a height map. Each one raises an island, and coral, rock and sand are drawn on top. To light that, every pixel looks around itself 14 times for soft shade, then takes 26 steps toward the sun to see if something is in the way.',
            'Do all of it in one frame and that frame runs long. The fish stop, then jump. On a page you might forgive that. On a wallpaper you see it all day.'
          ],
          fix: [
            'The sun does not move fast, so nobody can tell if the light is a third of a second old. When the sun has moved a small set amount, the new light is worked out in ten strips from one end of the screen to the other, one strip per frame. If you grab the clock and drag the sun yourself, it switches to three bigger strips to keep up with your hand.',
            'Moving an icon is a bigger job. The reef waits 350 milliseconds in case you are still moving things, builds a whole new sea floor, and fades from the old one to the new one.'
          ],
          proof: 'Drag the hour on the live reef. The shadows follow your hand and the fish do not stop.'
        },
        figure: {
          id: 'light-strips',
          do: 'Drag the sun. Then slow the strips down to see the new light move across the sand, one band at a time.',
          still: 'assets/reef-gold.jpg'
        },
        steps: [
          ['Read', 'Where your icons are, what kind they are, how big and how old.'],
          ['Raise', 'Each icon lifts an island out of the water. Noise shapes the shore.'],
          ['Plant', 'Coral takes its color from the icons nearby.'],
          ['Draw', 'The sea floor becomes three pictures: color, height and glow.'],
          ['Light', 'Shade and sun shadows, one strip per frame, ten strips in all.'],
          ['Flood', 'Waves, ripples, tide, and light dancing on the sand.'],
          ['Fill', 'Fish below, boats above, weather over all of it.']
        ],
        code: {
          title: 'Late light, in strips',
          lang: 'js',
          file: 'live/reef.js, the file that ships',
          url: '/live/reef.js',
          note: 'This is the shipped file, squeezed small by a tool, with line breaks put back. The short names are the tool\'s. I is how far the sun has moved, V is how many strips, Jt is the strip we are on. The scissor makes the graphics card touch only that strip.',
          text: String.raw`function F(){
  let L=d.sunDir, I=It&&Math.hypot(L[0]-It[0], L[1]-It[1], L[2]-It[2]);
  if(!Qt&&I>.012&&(Qt=L.slice(), Jt=0, T.sun=Qt), !Qt) return;
  let V=Mt||I>.2?3:10;
  T.light(M, Jt/V, (Jt+1)/V), ++Jt>=V&&(It=Qt, Qt=null, Jt=0)
}

light(s, i=0, a=1){
  let n=this.gl, h=Math.floor(i*this.H), m=Math.ceil(a*this.H);
  s.sf.bind(), n.enable(n.SCISSOR_TEST), n.scissor(0, h, this.W, m-h),
  this.shade.use().set({uH:s.hei, uPx:[1/this.W, 1/this.H], uSun:this.sun, uU:this.U}),
  $t(n), n.disable(n.SCISSOR_TEST)
}`
        },
        also: {
          title: 'Version 2.0 thought a busy computer was a bad one',
          text: 'When frames ran slow, 2.0.0 made the picture softer to save work. But frames also run slow when you are busy doing something else, and then you got a blurry reef for no reason. 2.0.1, out the same day, times four real frames before it decides, and only softens if the best of the four is slow too. It also fixed nightfall, which used to switch from sun to moon in one jump. Now it fades, as is traditional.'
        },
        proof: [
          'The lagoon on this site is the real wallpaper. Drag an icon and the beach moves.',
          'All 94 pictures, from palms and boats to the little file icons, travel in two files, 821 KB together.',
          'The app can reach two addresses, both at open-meteo.com, and only for the weather.'
        ]
        /* ai: missing on purpose. Say here who or what made the 94 pictures, and what Claude Code did */
      }
    },

    /* ------------------------------------------------------------ Gremlets */
    {
      id: 'gremlets',
      title: 'Gremlets',
      kind: 'Desktop companions',
      line: 'Fifty tiny pixel creatures that walk on your windows and garden while you work.',
      solved: 'A clear sheet over your screen takes every click or none. Mine wakes up only when the pointer is on a creature, so every other click goes to your apps.',
      stage: 'out',
      status: 'Out for Mac',
      bench: 'Version 2.3.0 is out for Mac. An iPhone app is in TestFlight.',
      feature: 4,
      date: '2026-11-06', updated: '2026-12-28',
      version: '2.3.0',
      platform: ['macOS 13 or newer, Apple silicon'],
      price: 'Free',
      accent: '#6ca84a',   /* the moss they walk on */
      cover: { src: 'assets/gremlets-lineup.png', w: 1688, h: 848, pixel: true, alt: 'All fifty Gremlets in rows: a frog, a koala, a red panda, a mushroom, a little cloud and many more' },
      lead: [
        'Little creatures that live on your Mac. They walk along the Dock, hop up onto your app windows, ride along when you drag one, nap in piles and throw dance parties.',
        'While you work they work too, watering the moss and mowing the grass that grows along your screen. No plant dies because you took a day off.'
      ],
      media: [
        { src: 'assets/site/gremlets-evening.mp4', poster: 'assets/site/gremlets-evening.png', w: 1280, h: 720, pixel: true, alt: 'Eight Gremlets at dusk: a rabbit strolls along the top of a window, a potato sleeps next to it, a small flame jumps up to join them and the rest are on the moss below', caption: 'An evening scene, put together from the real sprites' }
      ],
      walkers: ['Mossfawn', 'Flurrie', 'Kindlet', 'Lilypip', 'Capyzen', 'Dandelet', 'Alpocco', 'Swirlby'],
      embed: { url: 'https://braydonhartai.com/gremlets/web/', title: 'Gremlets, the web version', w: 1180, h: 664, still: 'assets/site/gremlets-web.jpg', note: 'This is the earlier web version, from before I cut the cast down. It still has some creatures that are not in the Mac app. The Mac app lives on your real desktop and has fifty.' },
      stills: [
        { src: 'assets/gremlets-bonsai.png', w: 1365, h: 114, pixel: true, alt: 'Seven stages of a small pixel bonsai, from a sprout to a full tree', caption: 'If you use Claude Code, each project can grow its own bonsai' },
        { src: 'assets/gremlets-homes.png', w: 1150, h: 208, pixel: true, alt: 'A toadstool cottage and a garden shed, each by day and by night', caption: 'The toadstool cottage and the shed, by day and by night' }
      ],
      stats: [
        ['50', 'creatures, each one of a kind'],
        ['448', 'automated tests'],
        ['0', 'plants that die while you are away']
      ],
      groups: [
        { title: 'What they do', items: [
          ['Live on your windows', 'They hop onto the top edge of a window, ride along when you drag it and tumble off when it closes.'],
          ['Keep a garden', 'Moss creeps along your window tops and the bottom of the screen. They water it, mow it and climb down the long bits to snip them.'],
          ['Go on expeditions', 'A treasure chest turns up somewhere hard to reach, and a Gremlet plans a route across your windows to fetch it.'],
          ['Hide when it matters', 'They slip off screen while an app is using your camera or microphone.']
        ]},
        { title: 'How they treat you', items: [
          ['They notice, they do not watch', 'They react to which app is in front, not to what you type or what is on your screen.'],
          ['Focus', 'Start a focus session and they doze while you work, then throw a party when the break starts.'],
          ['Your clicks are yours', 'A click goes to your app unless it lands on a creature or something that belongs to them.']
        ]}
      ],
      links: {
        get: { label: 'Download for Mac on GitHub', url: 'https://github.com/Braydon2622/gremlets/releases/latest' },
        source: { label: 'Read the code', url: 'https://github.com/Braydon2622/gremlets' }
      },
      notes: [
        'macOS 13 or newer on Apple silicon. Signed and notarized by Apple. Unzip it, drag it to Applications, and look for the little Gremlet in your menu bar.',
        'There is an early Windows build in the same release. It was made and tested on a Mac, so expect surprises.',
        'The code is open under the MIT license. The characters and their art are mine, all rights reserved.'
      ],
      case: {
        title: 'A window is only a ledge where you can see it',
        result: 'A signed Mac app with fifty original characters and 448 automated tests.',
        role: 'I designed every creature and built the app, working with Claude',
        tools: ['Swift', 'AppKit', 'Core Animation', 'Swift Testing', 'Go'],
        status: 'Version 2.3.0 is out for Mac. An iPhone app is in TestFlight.',
        problem: 'Focus apps like to punish you. Miss a day and the tree dies. I wanted the opposite: company, not a scoreboard. Small creatures that share your screen, get on with their own jobs, and treat the windows you already have open as the scenery.',
        hard: {
          title: 'Creatures that stand on your real windows and leave your clicks alone',
          broke: [
            'The Mac will tell you where every window is. It will not tell you which parts you can see. Treat every top edge as a ledge and you get a frog standing on nothing, because its window is hidden behind your browser.',
            'Clicks are worse. The creatures live on a clear sheet over your whole screen. A sheet like that takes every click or it takes none. You can write code that says "not for me", but the click is not passed on to the app underneath. It is just gone.'
          ],
          fix: [
            'For the ledges: take each window\'s top edge, look at every window in front of it, and cut away the parts they cover. What is left might be one piece or several. Anything shorter than 24 points is dropped, since nobody can stand there with dignity. Each creature also remembers which window it is on, so when you drag that window, it goes along for the ride.',
            'For the clicks: the sheet ignores your mouse by default. It checks whether the pointer is over a solid pixel of a creature, wakes up only then, and goes back to sleep as soon as you leave.'
          ],
          proof: 'One test runs eight creatures for ten pretend minutes, with windows sliding and closing, and fails if anyone ends up off the screen.'
        },
        figure: {
          id: 'window-ledges',
          do: 'Drag the windows over each other. The green edges are the ones a Gremlet can stand on. Move a window with someone on it.',
          still: 'assets/gremlets-lineup.png'
        },
        steps: [
          ['Look', 'The list of windows, front to back, about ten times a second. Faster while someone is riding one.'],
          ['Cut', 'Visible edges become platforms. Hidden ones do not.'],
          ['Move', 'Gravity, jumps and landings. Riders move with their window.'],
          ['Decide', 'Each creature scores what it could do next, then picks with weighted dice.'],
          ['Draw', 'One clear sheet per screen, one layer per creature.'],
          ['Click', 'Over a solid pixel the creature gets it. Anywhere else, your app does.']
        ],
        code: {
          title: 'Cutting away the parts you cannot see',
          lang: 'swift',
          file: 'Sources/GremletsCore/Surfaces.swift, lines 64 to 76',
          url: 'https://github.com/Braydon2622/gremlets/blob/main/Sources/GremletsCore/Surfaces.swift#L64-L76',
          note: 'It starts with the whole top edge of window i, then subtracts the width of every window in front that crosses that height. If nothing is left, it stops early.',
          text: String.raw`    public static func visibleTop(_ i: Int, _ windowsFrontToBack: [WindowInfo], screens: [Rect]) -> (screen: Int, spans: [Span])? {
        let win = windowsFrontToBack[i]
        let y = win.frame.maxY
        guard let si = screens.firstIndex(where: { y > $0.minY + 1 && y <= $0.maxY + 1
            && win.frame.maxX > $0.minX && win.frame.minX < $0.maxX }) else { return nil }
        let screen = screens[si]
        var spans = [Span(max(win.frame.minX, screen.minX), min(win.frame.maxX, screen.maxX))]
        for front in windowsFrontToBack[..<i] where front.frame.minY < y + 2 && front.frame.maxY > y - 2 {
            spans = Span.subtract(spans, Span(front.frame.minX, front.frame.maxX))
            if spans.isEmpty { break }
        }
        return (si, spans)
    }`
        },
        also: {
          title: 'The game of tag that would not end',
          text: 'In one test, two Gremlets spent 45 minutes out of 60 playing tag. Every time the runner landed from a jump, the game quietly started over. They were having a lovely time. Now landing only uses up the time that is left, and there is a test that makes sure the game ends.'
        },
        cut: 'In December I had every feature reviewed against one question: does it help company that grows with your work? I cut what did not. The estimate was around 25,000 lines.',
        proof: [
          'The code is public, tests included.',
          'It is signed and notarized by Apple, so it opens like any other Mac app.',
          'The basics need no Accessibility or screen recording permission. The extras that need one ask first.'
        ],
        ai: 'I designed every creature and built the app working with Claude. The sprites are not from an image model: a program in the same repo draws them from parts and poses.',
        next: 'The iPhone app, which is in TestFlight now.'
      }
    },

    /* ------------------------------------------------------------ Hearthside */
    {
      id: 'hearthside',
      title: 'Hearthside',
      kind: 'Live wallpaper',
      line: 'A painted village that rearranges itself around your desktop icons.',
      solved: 'Drop an icon and the whole village is worked out again in 24 milliseconds, on about half the CPU of my first version. Try it here.',
      stage: 'out',
      status: 'Early version out for Windows, still being built',
      bench: 'An early Windows version is out and the demo runs in your browser. I am still building the village.',
      feature: 5,
      date: '2026-11-21',
      version: '0.1.0',
      platform: ['Windows 10 and 11', 'Demo in any modern browser'],
      price: 'Free',
      accent: '#ee773b',   /* roof tiles at sunset */
      light: '#e59a5c',
      cover: { src: 'assets/hearthside-sunset.jpg', w: 1600, h: 900, alt: 'A village of tiled roofs in a forest at sunset, seen from above, with clearings around the desktop icons' },
      lead: 'A small village seen from high above, living behind your icons. Icons get open ground under them, houses and trees step aside, and paths link the groups. Villagers, a cat and a dog stroll the lanes. Drop an icon somewhere new and the ground ripples out from where it landed.',
      embed: { url: 'https://braydon2622.github.io/hearthside/?hour=18.6', title: 'Hearthside, running in the page', w: 1280, h: 720, still: 'assets/hearthside-night.jpg' },
      media: [
        { src: 'assets/loops/hearthside-sunset.mp4', poster: 'assets/loops/hearthside-sunset.jpg', w: 1280, h: 720, secs: 10, caption: 'Sunset', alt: 'The village from above in warm evening light. A hand moves one desktop icon, and houses and paths rebuild around it' },
        { src: 'assets/loops/hearthside-noon.mp4', poster: 'assets/loops/hearthside-noon.jpg', w: 1280, h: 720, secs: 10, caption: 'Noon', alt: 'The same desktop at noon. An icon is dropped between the houses and a clearing opens under it' },
        { src: 'assets/loops/hearthside-night.mp4', poster: 'assets/loops/hearthside-night.jpg', w: 1280, h: 720, secs: 10, caption: 'Night', alt: 'The same village at night with lit windows and lanterns' }
      ],
      stills: [
        { src: 'assets/hearthside-noon.jpg', w: 1600, h: 900, alt: 'The village at noon with desktop icons in clearings', caption: 'Noon' },
        { src: 'assets/hearthside-night.jpg', w: 1600, h: 900, alt: 'The village at night, lit by lanterns along the path', caption: 'Night' },
        { src: 'assets/hearthside-fill-noon.jpg', w: 1600, h: 900, alt: 'A desktop full of icons, each on its own square of lawn', caption: 'Fill the desktop and the village turns into lawns and lanes' }
      ],
      stats: [
        ['28', 'colors in the one palette every sprite shares'],
        ['1,100+', 'bushes, flowers and fences placed by code'],
        ['5 to 9%', 'of one CPU core while it moves, on my laptop'],
        ['Under 1%', 'when a window covers the desktop']
      ],
      groups: [
        { title: 'How the village thinks', items: [
          ['One light', 'No sprite carries its own shadow. The engine casts them all from the same sun, so everything sits in the same scene.'],
          ['One palette', 'Every painted sprite is snapped to the same 28 colors, so art from different sheets looks like one set.'],
          ['Quiet near icons', 'Detail fades out close to an icon, so its name stays easy to read.'],
          ['Room for a mess', 'Crowd the screen and the village becomes a district of lawns and cobbled lanes.']
        ]}
      ],
      links: {
        demo: { label: 'Play with the demo', url: 'https://braydon2622.github.io/hearthside/' },
        get: { label: 'Download for Windows on GitHub', url: 'https://github.com/Braydon2622/hearthside/releases/latest' },
        source: { label: 'Read the code', url: 'https://github.com/Braydon2622/hearthside' }
      },
      notes: [
        'Windows 10 or 11, including 24H2. The installer is about 5 MB and needs no admin rights.',
        'The installer is not signed yet, so Windows may say it protected your PC. Click More info, then Run anyway.',
        'It reads where your icons are, never what they are called.'
      ],
      case: {
        title: 'The village was cheap to rebuild. Drawing it was not',
        result: 'It works out the whole village again in 24 milliseconds when you drop an icon, on about half the CPU of the version I started with.',
        role: 'Designed, directed and shipped by me, built with Claude Code',
        tools: ['Rust', 'Tauri', 'JavaScript', 'WebGL2', 'GLSL', 'PowerShell'],
        status: 'Windows installer 0.1.0 is out. I am still working on it.',
        problem: 'A busy wallpaper fights your icons, and your icons usually lose. I wanted the wallpaper to be the polite one: put an icon down and the houses move. And because it runs all day behind your actual work, it had to do that without eating the computer.',
        hard: {
          title: 'The land is one field, worked out only when you let go',
          broke: [
            'The first version animated the ground square by square: this one is turning into plaza, that one is turning into path. It looked like squares.',
            'So I replaced it. Every icon now adds a soft hill of open ground. Add up the hills, bend the sum with a little noise, and wherever it is high enough is a clearing. One shape, no squares. Then I measured the whole app. It had gone from about 14% of a CPU core to about 15%. Some of that is noise, but my beautiful new ground had certainly not made anything faster.'
          ],
          fix: [
            'The ground was not the problem. It takes 9 milliseconds, and only when you drop an icon. The old ground and the new ground both go to the graphics card, which blends from one to the other in a ripple while the processor does nothing.',
            'The cost was in the plumbing. Four full screen canvases were stacked on top of each other, so I made them one. The browser\'s animation clock stays awake 60 times a second even for frames you skip, so I swapped it for a plain timer: about 12% down to 9%. Then I asked the browser for its low power mode, which took it from about 9.6% to 5.5%. That was a one line change, and it beat most of my clever ideas.'
          ],
          proof: 'Before and after, same laptop, same conditions: 14.9 to 16.2% of one core became 4.9 to 8.1%. With the last of the art added it sits at 6.7 to 9.3%.'
        },
        figure: {
          id: 'land-field',
          do: 'Drag an icon and let go. Switch to Hills to see what decides where the houses can stand.',
          still: 'assets/hearthside-noon.jpg', home: true
        },
        compare: {
          before: { src: 'assets/hearthside-before.jpg', w: 1600, h: 900, label: 'Squares' },
          after: { src: 'assets/hearthside-after.jpg', w: 1600, h: 900, label: 'One field' },
          alt: 'The same desktop in the first version, with square plazas, and in the second, with worn round clearings',
          caption: 'The same icons in the first version and the rebuild. Look at the ground under them.'
        },
        steps: [
          ['Ask', 'Windows says where each icon is. Only changes are passed on.'],
          ['Add up', 'Icons are soft hills, paths are ridges, and noise bends the lot.'],
          ['Outline', 'The sum becomes a distance map: how far every point is from the edge of a clearing.'],
          ['Ripple', 'The graphics card blends the old land into the new, starting where you let go.'],
          ['Build', 'Houses, trees and fences go wherever there is room, all in one draw.'],
          ['Light', 'One sun, one set of shadows, and a color grade for the hour.']
        ],
        code: {
          title: 'A ripple that costs the processor nothing',
          lang: 'glsl',
          file: 'web/js/ground.js, lines 62 to 69',
          url: 'https://github.com/Braydon2622/hearthside/blob/main/web/js/ground.js#L62-L69',
          note: 'Every pixel holds two answers, the old land and the new. The further it is from where you dropped the icon, the longer it waits before it changes its mind.',
          text: String.raw`    // The land field here, part way between the old and the new one.
    vec4 field(vec2 px) {
      vec2 uv = px / uFieldPx;
      vec4 a = texture(uOld, uv), b = texture(uNew, uv);
      float delay = uDrop.z > 0.5 ? min(0.9, length(px - uDrop.xy) / 900.0) : 0.0;
      float t = smoothstep(0.0, 1.0, clamp((uT - delay) / uMorph, 0.0, 1.0));
      return mix(a, b, t);
    }`
        },
        proof: [
          'The code is public, with a build log that has pictures and a measurement for each step.',
          'With 99 icons on the desktop, the whole world is worked out again in 24 milliseconds.',
          'All of these numbers come from one laptop. It did not get lighter on memory, and I have not tested a wide range of machines yet.'
        ],
        ai: 'The painted sprites and ground textures are AI generated, from prompts written for this project, then cut, matched to one palette and edge painted by a script. The ground, shadows, light, small plants and movement are code, built with Claude Code.',
        next: 'Signing the installer, and repainting the small props so they are seen from as high up as the houses.'
      }
    },

    /* ------------------------------------------------------------ Winterville */
    {
      id: 'winterville',
      title: 'Winterville',
      kind: 'Desktop game',
      line: 'A snowy pixel town along the bottom of your screen that grows a little every day you visit.',
      solved: 'It covers your screen and still lets clicks through. Only a click on the town itself belongs to the town.',
      stage: 'out',
      landing: true,
      date: '2026-11-27', updated: '2026-12-16',
      version: '1.2.1',
      platform: ['macOS 12 or newer, Apple silicon or Intel'],
      price: 'Free',
      accent: '#90a3e0',   /* snow at night */
      cover: { src: 'assets/winterville-town.png', w: 1920, h: 360, pixel: true, alt: 'A wide pixel town in the snow at night, with a clock tower, small houses and mountains behind' },
      lead: 'A little town settles along the bottom of your screen for the winter. Snow piles up on your real windows and tumbles off when you move them. Open one door on the calendar each day and the town grows. When the thirty doors are open the snow melts, and a spring calendar begins.',
      media: [
        { src: 'winterville/media/village-strip.mp4', poster: 'winterville/media/village-strip.jpg', w: 1440, h: 462, secs: 22, caption: 'The whole town in daylight', alt: 'The pixel town in daylight with northern lights over the mountains and villagers walking about' }
      ],
      stills: [
        { src: 'assets/winterville-calendar.png', w: 1088, h: 832, pixel: true, alt: 'The winter calendar: thirty numbered doors with presents and buildings behind them', caption: 'The winter calendar. A new door every day you visit' },
        { src: 'assets/winterville-train.png', w: 1360, h: 360, pixel: true, alt: 'A steam train pulls into the snowy town', caption: 'The Winter Express pulls in' },
        { src: 'assets/winterville-market.png', w: 1360, h: 360, pixel: true, alt: 'Market stalls and garlands in the town square', caption: 'Garlands and the market' },
        { src: 'assets/winterville-windows.png', w: 1460, h: 362, pixel: true, alt: 'Two windows with icicles underneath and a string of lights between them', caption: 'Lights and icicles on your windows' },
        { src: 'assets/winterville-frost.png', w: 1920, h: 1032, pixel: true, alt: 'Frost creeping in from the edges of a desktop', caption: 'Frost creeps in while you are away' }
      ],
      stats: [
        ['30', 'doors on the winter calendar'],
        ['30', 'more when the snow melts and spring arrives'],
        ['40+', 'buildings the town can grow into'],
        ['9', 'animal visitors, including a rare yeti']
      ],
      groups: [
        { title: 'A town that grows', items: [
          ['The calendar', 'One door a day. Doors bring gifts, new styles and new buildings: a toy shop, an ice palace, a giant snow globe, the mail train. Door 24 is Christmas Eve in town.'],
          ['Snowflakes', 'The snow you see falling is the town\'s money. Spend it on lamp posts, igloos or a cocoa stand, and on hats and scarves for the folk.'],
          ['Town projects', 'Start a snow castle and the folk carry snow to the site until it is finished.'],
          ['Then spring', 'The snow melts and a second calendar begins: flower boxes, kite day, ducklings on the pond.']
        ]},
        { title: 'It plays with your desktop', items: [
          ['Snow on your windows', 'It piles up on every window, hangs icicles underneath and strings lights between them. Shake a window hard for a blizzard.'],
          ['Pick them up', 'Drag a snow folk onto a window, or roll a snowball and start a fight. They throw back.'],
          ['Draw a sled run', 'Hold Alt and drag a line anywhere on the screen. Somebody will sled down it.'],
          ['Frost', 'Leave for a while and frost creeps in from the edges. Wipe it off when you are back.']
        ]},
        { title: 'The folk remember', items: [
          ['Residents', 'Every one has a name and a temper: grumpy, brave, giggly or sleepy. They remember rides, avalanches and exactly how many times you hit them.'],
          ['Gossip', 'They make best friends, fall in love, have babies and tell you all about each other.'],
          ['Snowball post', 'Throw a snowball to a real friend with a short code, and one of your folk turns up in their village.']
        ]},
        { title: 'It knows you are working', items: [
          ['Focus clock', 'Start a focus session and the town builds a big snowman while you work.'],
          ['Quiet on calls', 'The town hushes while you are in a meeting and asks how it went afterwards.'],
          ['Real weather', 'Switch it on and the first real snow where you live sets off a festival in town.']
        ]}
      ],
      links: {
        product: { label: 'Visit Winterville', url: '/winterville/' },
        get: { label: 'Download free on itch.io', url: 'https://braydon262.itch.io/winterville' }
      },
      notes: [
        'Free, 43 MB, signed and notarized by Apple. A Windows version is coming.',
        'It never reads what is inside your windows and never records sound or the screen. Nothing is sent unless you switch on Real weather.',
        'Stills are from a test build, taken over a plain backdrop.'
      ],
      case: {
        title: 'A desktop game that lets your clicks through',
        result: 'A desktop game you can leave running all day, out and free for Mac.',
        role: 'Made by me at Azoki Studios',
        problem: 'A game wants your attention. A desktop is where you are trying to give it to something else. I wanted a place that feels alive in winter and rewards you for coming back once a day, and that has the manners to leave you alone the rest of the time.',
        hard: {
          title: 'It covers your screen and still lets every click through',
          labels: ['What makes it hard', 'How it works now'],
          broke: 'The town has to sit in front of your windows, or snow could never land on them. But anything in front of your windows is also in front of your work. One stolen click in the middle of an email and the whole town gets deleted.',
          fix: 'The game is a see through window over your desktop. A click passes straight through it to your app, unless it lands on something in the town: a villager, a visitor, a building. It looks at where your windows are so snow can settle on them, and it looks at nothing inside them. When you are in a call the town goes quiet, and it asks how it went afterwards.',
          proof: 'The clips on the Winterville page were filmed with a phone on a real MacBook, with a browser and a music player open behind the snow.'
        },
        figure: {
          id: 'click-through',
          do: 'Click around. Snow passes the click to the window behind it, a villager or a building keeps it. Then switch to One solid sheet and try to finish the list. This is a small model made for this page, not the game itself.',
          still: 'assets/figures/click-through.jpg'
        },
        steps: [
          ['Notice', 'Where your windows are, how long you have been away, whether a call is on.'],
          ['React', 'Snow settles, frost creeps in, the town hushes.'],
          ['Draw', 'One see through window over the whole desktop.'],
          ['Decide', 'A click on the town goes to the town. Every other click is yours.']
        ],
        proof: [
          'Signed and notarized by Apple, for Apple silicon and Intel.',
          'Many of the small sprites are drawn by code from grids of letters, and the sound effects are made when the game starts.'
        ],
        next: 'A Windows version.'
      }
    },

    /* ------------------------------------------------------------ Hyaline */
    {
      id: 'hyaline',
      title: 'Hyaline',
      kind: 'Browser extension',
      line: 'A glass creature that crawls across your web pages and eats words.',
      solved: 'The glass bends the live words behind it, and it eats some of them. One click puts every word back.',
      stage: 'out',
      date: '2026-11-30',
      version: '4.4.0',
      platform: ['Chrome and Edge, on Windows, Mac and Linux'],
      price: 'Free',
      accent: '#de5641',   /* the koi's markings */
      cover: { src: 'assets/hyaline-spider.jpg', w: 1600, h: 1000, alt: 'A glass spider with long thin legs standing on the words of a dark web page' },
      lead: 'Turn it on and a small creature made of clear glass walks whatever page you are reading. Its feet land on words and mark them. Now and then it lifts a word off the page, letter by letter, and eats it. Switch tabs and it follows you, still carrying its words.',
      media: [
        { src: 'assets/loops/hyaline-koi.mp4', poster: 'assets/loops/hyaline-koi.jpg', w: 1280, h: 720, secs: 9, caption: 'The koi, at night', alt: 'A glass koi with red markings swims across a dark page, bending the text under it' },
        { src: 'assets/loops/hyaline-crystal.mp4', poster: 'assets/loops/hyaline-crystal.jpg', w: 1280, h: 720, secs: 9, caption: 'Crystal, reading', alt: 'A chain of clear glass beads walks across a page of text, framing words with its feet' },
        { src: 'assets/loops/hyaline-spider.mp4', poster: 'assets/loops/hyaline-spider.jpg', w: 1280, h: 720, secs: 9, caption: 'The spider, at night', alt: 'A glass spider steps from word to word on a dark page' },
        { src: 'assets/loops/hyaline-maglev.mp4', poster: 'assets/loops/hyaline-maglev.jpg', w: 1280, h: 720, secs: 9, caption: 'Maglev, laying its own rail', alt: 'A train of glass capsules glides down a white page on a thin rail' }
      ],
      stills: [
        { src: 'assets/hyaline-near-crystal.jpg', w: 820, h: 512, alt: 'Crystal, a centipede of clear glass beads', caption: 'Crystal' },
        { src: 'assets/hyaline-near-lattice.jpg', w: 800, h: 500, alt: 'Lattice, glass beads with a wireframe solid inside each one', caption: 'Lattice' },
        { src: 'assets/hyaline-near-spider.jpg', w: 640, h: 400, alt: 'Spider, a glass body on eight long legs', caption: 'Spider' },
        { src: 'assets/hyaline-near-walker.jpg', w: 636, h: 398, alt: 'Walker, a four legged robot of glass panes', caption: 'Walker' },
        { src: 'assets/hyaline-near-maglev.jpg', w: 880, h: 550, alt: 'Maglev, a train of glass capsules', caption: 'Maglev' },
        { src: 'assets/hyaline-near-koi.jpg', w: 840, h: 525, alt: 'Koi, a glass fish with red markings', caption: 'Koi' }
      ],
      stats: [
        ['6', 'glass bodies, from a centipede to a koi'],
        ['0', 'network requests: nothing leaves your computer'],
        ['1', 'click to put every word back']
      ],
      groups: [
        { title: 'Six bodies', items: [
          ['Crystal', 'A centipede of clear glass beads that bend the page behind them like lenses.'],
          ['Lattice', 'The same animal with a wireframe solid turning inside each bead.'],
          ['Spider', 'A small glass head and a big glass body on eight long legs.'],
          ['Walker', 'A four legged robot of glass panes.'],
          ['Maglev', 'A train of glass capsules that lays its own rail as it goes.'],
          ['Koi', 'One smooth body with its markings set in like stained glass, and a long tail that flows behind it. Every koi is one of six real varieties.']
        ]},
        { title: 'What it does', items: [
          ['Reads', 'Every word a foot lands on gets a thin frame, an underline, a strike or a ring, joined by a fine line to the last one.'],
          ['Eats', 'The head lifts a word off the page letter by letter. A centipede grows a segment every few words.'],
          ['Replants', 'Words it is carrying get set back into other text, even on another tab.'],
          ['Follows you', 'Change tabs and it leaves through a ring at the edge of the window and walks into the new one.']
        ]},
        { title: 'Play with it', items: [
          ['Pet it', 'Hold the mouse still on it and it purrs.'],
          ['Throw it', 'Pick it up and let go while moving.'],
          ['Feed it', 'Drag highlighted text onto it.'],
          ['Music', 'It steps in time to whatever is playing in the tab.'],
          ['A found poem', 'Save a picture of a short poem made from the last words it ate.']
        ]}
      ],
      links: {
        get: { label: 'Download free on itch.io', url: 'https://braydon262.itch.io/hyaline' }
      },
      notes: [
        'To install it: unzip it, open chrome://extensions (or edge://extensions), turn on Developer mode, click Load unpacked and choose the Hyaline folder.',
        'Nothing it does is permanent. Switch it off or reload and the page is back. It never touches anything you can type in.'
      ],
      case: {
        title: 'A glass creature that bends real words and puts every one back',
        result: 'A creature of clear glass that walks on any web page, out and free for Chrome and Edge.',
        role: 'Made by me at Azoki Studios',
        problem: 'The web is full of things that sit on top of the page and want something from you. I wanted a creature that lives in the page, touches the actual words, and wants nothing except a noun now and then.',
        hard: {
          title: 'Bending real text without damaging the page',
          labels: ['What makes it hard', 'How it works now'],
          broke: 'A picture of glass on top of a page looks stuck on. Real glass bends whatever is behind it, and here that is somebody else\'s article, which you are halfway through reading and would like to have back.',
          fix: 'The body is a chain of glass beads, and each bead is a small window that bends the page behind it through a refraction map, so the words really do warp as it walks over them. The marks its feet leave use the browser\'s own highlight layer. One click on Heal page puts every word back, and so does a reload.',
          proof: 'Watch the text under the koi in the clip. Those are the page\'s own letters, bending.'
        },
        figure: {
          id: 'glass-words',
          do: 'Drag the creature over the words, then press Heal page. The words are ordinary text on this page. The figure is a small model I made for this page, not the extension itself.',
          still: 'assets/figures/glass-words.jpg'
        },
        steps: [
          ['Find', 'The words on the page.'],
          ['Step', 'Each foot picks a word to stand on.'],
          ['Mark', 'The browser\'s highlight layer draws the frames and lines.'],
          ['Bend', 'Each glass bead warps the page behind it.'],
          ['Eat', 'The head lifts a word away, letter by letter.'],
          ['Heal', 'One click and it is all back.']
        ],
        also: {
          title: 'I redesigned the train twice, then put the first one back',
          text: 'Hyaline came out on 30 November. That evening the glass train got a new body in 4.2.0 and a new front in 4.3.0. My note for 4.4.0, same evening, reads in full: the original maglev is back.'
        },
        proof: [
          'Six bodies, all in the one free download.',
          'It makes no network requests.'
        ]
      }
    },

    /* ------------------------------------------------------------ Coded Lens */
    {
      id: 'codedlens',
      title: 'Coded Lens',
      kind: 'Web tool',
      line: 'Drop in a video or a photo and get it back as moving ASCII art.',
      solved: 'Giving people a video usually takes a server. Here your own browser draws every frame and records it, so the file never leaves you.',
      stage: 'out',
      status: 'Live at codedlens.com',
      date: '2026-11-20',
      platform: ['Any modern browser, best in Chrome or Edge'],
      price: 'Free, with a Pro version',
      accent: '#dcd46f',   /* the moon in the Starry Night poster */
      cover: { src: 'assets/codedlens-starry.jpg', w: 1000, h: 750, alt: 'The Starry Night redrawn in thousands of colored letters with Coded Lens' },
      lead: 'Give it a clip or a photo and every frame is rebuilt from colored letters. Then download it as a video for TikTok, Reels or Shorts. It all runs in your browser, so your clip never leaves your device.',
      embed: { url: 'https://codedlens.com/', title: 'Coded Lens, running in the page', w: 1180, h: 664, still: 'assets/codedlens-wave.jpg' },
      stills: [
        { src: 'assets/codedlens-starry-zoom.jpg', w: 900, h: 900, alt: 'A close up of the sky: blue and yellow letters, stars and plus signs', caption: 'Starry Night, close enough to read' },
        { src: 'assets/codedlens-wave.jpg', w: 1000, h: 750, alt: 'The Great Wave drawn in white characters on blueprint blue', caption: 'The Great Wave, in the Blueprint look' },
        { src: 'assets/codedlens-scream.jpg', w: 1000, h: 1333, alt: 'The Scream drawn in characters in heat camera colors', caption: 'The Scream, in the Thermal look' },
        { src: 'assets/codedlens-jelly.jpg', w: 1000, h: 1333, alt: 'Jellyfish rising through dark water, drawn in characters', caption: 'Jellyfish, in the Sea Night look' }
      ],
      stats: [
        ['10', 'looks, from Code Sea to Matrix Rain'],
        ['3', 'of them free: Code Sea, Sea Night and Blocks'],
        ['0', 'uploads: everything is drawn on your own device'],
        ['9', 'posters for sale that were made with it']
      ],
      groups: [
        { title: 'How it works', items: [
          ['Drop', 'Pick a video or a photo, or drag one onto the page.'],
          ['Tune', 'How many letters cross the frame, which characters stand for light and dark, the colors, edges, glow and sparkle.'],
          ['Record', 'It plays the clip once in real time and hands you a video to download.']
        ]},
        { title: 'On paper', items: [
          ['The posters', 'Nine prints made with Coded Lens, from Starry Night to The Great Wave in blueprint, are for sale at Azoki Market.']
        ]}
      ],
      links: {
        product: { label: 'Open Coded Lens', url: 'https://codedlens.com' }
      },
      notes: ['Free looks carry a small codedlens.com mark on what you export. Pro unlocks every look, clean exports and 4K.'],
      case: {
        title: 'A browser can make the video itself if you let it play once',
        result: 'A free tool that is live on the web, and the press behind nine posters that are for sale.',
        role: 'Made by me at Azoki Studios',
        problem: 'ASCII art looks great and is a chore to make, especially if it has to move. I wanted something you can use without reading anything: drop a clip in, choose the letters, get something you can post.',
        hard: {
          title: 'Making a video without ever receiving the file',
          labels: ['What makes it hard', 'How it works now'],
          broke: 'The usual way is upload, wait in line, download. That means a server, a bill that grows with every visitor, and a pile of other people\'s videos I would rather not have.',
          fix: 'So there is no upload. Your own browser draws every frame. When you press record, it plays the clip once in real time and saves what it draws. A ten second clip takes ten seconds. It is not the fastest way to make a video, but it is private.',
          proof: 'The posters are the hard test. Print one at 32 by 24 inches and there is nowhere for a lazy letter to hide.'
        },
        figure: {
          id: 'letter-press',
          do: 'Pick a picture, or use one of your own: it stays on your device. Then record it and get a video back. This is a small model of the idea, made for this page. The real tool has ten looks and far more settings.',
          still: 'assets/figures/letter-press.jpg'
        },
        steps: [
          ['Drop', 'A clip or a photo, opened by your browser.'],
          ['Choose', 'Letters across, which characters, colors, edges and glow.'],
          ['Draw', 'Every frame is rebuilt in colored characters.'],
          ['Record', 'The clip plays once, in real time.'],
          ['Keep', 'A video to post, or a picture big enough to print.']
        ],
        proof: [
          'All nine posters at Azoki Market were made with it, using five of its ten looks.',
          'It is live now. Try it with your own clip.'
        ]
      }
    }
  ]
};

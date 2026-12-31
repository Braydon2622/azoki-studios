# Adding a project

Everything the site says about your projects is in one file: `js/works.js`.
Change that file, run one command, look, push. You never edit the pages it makes.

## Add one (five minutes)

1. Open `js/works.js`, find the bottom of the `works` list, and paste this above the last `]`.
   Put a comma after the entry before it.

```js
    {
      id: 'my-thing',
      title: 'My Thing',
      kind: 'Desktop toy',
      line: 'One sentence a stranger can picture.',
      stage: 'bench'
    }
```

2. Run `node tools/build.js`.

That is a finished entry. Those five fields are the only ones it needs. The id becomes the
address (`azokistudios.com/my-thing/`), so use small letters and hyphens, and do not change
it once people have the link.

## Move it from the bench to out

Change `stage: 'bench'` to `stage: 'out'` and build again. It moves by itself, and every count
and list on the site follows. This is a good moment to fill in what people need to get it:

```js
      stage: 'out',
      date: '2027-02-14',
      version: '1.0.0',
      platform: ['Windows 10 and 11', 'macOS 13 or newer'],
      price: 'Free',
      accent: '#c9ab5c',
      cover: { src: 'assets/my-thing.jpg', alt: 'What the picture shows' },
      lead: 'Two or three sentences about what it is like to use.',
      media: [
        { src: 'assets/loops/my-thing.mp4', poster: 'assets/loops/my-thing.jpg',
          caption: 'Short caption', alt: 'What happens in the clip' }
      ],
      links: {
        get: { label: 'Download free', url: 'https://...' },
        source: { label: 'Read the code', url: 'https://github.com/...' }
      },
```

Out, but you are still working on it? Keep `stage: 'out'` and add
`bench: 'What you are doing to it now.'` It shows in both places.

Want it big on the home page? Add `feature: 6`. Lower numbers come first. The rest share a row of
two columns.

Add a `solved` line too: one or two plain sentences with the problem and the answer. The home page prints it
next to the project under "The hard part". It is the line people hiring read, so write it so that a
stranger understands it.

A bench entry with only the five fields has no page of its own, so its name is not a link. It gets a
page as soon as there is a picture, a lead, a demo or a case study to put on it.

Pictures go in `assets/`, loops in `assets/loops/`. Aim for 1600 by 900 pictures and silent
8 second clips at 1280 by 720, under 2 MB. For the picture people see when they paste the
link, save one at 1200 by 630 as `assets/share-my-thing.jpg`.

## Add the case study later

Add a `case` block when you have something to tell. Start with these. Each part you leave out
simply does not appear.

```js
      case: {
        title: 'What you found out, in one line',
        result: 'What exists now because of it.',
        role: 'Designed, directed and shipped by me, built with Claude Code',
        tools: ['JavaScript', 'WebGL2'],
        problem: 'Why this should exist. Two or three sentences.',
        hard: {
          title: 'The idea that fixed it',
          broke: 'What went wrong first.',
          fix: 'What you did about it.',
          proof: 'How anyone can check.'
        },
        ai: 'One honest line about what AI did.',
        next: 'What is next.'
      }
```

Nothing broke on this one? Do not invent it. Put `labels: ['What makes it hard', 'How it works now']`
inside `hard` and the two columns get those names in place of "What broke" and "What fixed it".

A figure people can play with goes in `case`, next to `hard`, as `figure: { id: 'my-figure', do: 'What to try.',
still: 'assets/figures/my-figure.jpg' }`. It needs `js/figures/my-figure.js` and `css/figures/my-figure.css`.
`js/figures/click-through.js` is a short one to copy. With `home: true` it runs on the home page as well.
It then starts when you come near and stops when you leave, so the page never holds too many at once.

There is more if you want it (a diagram from `steps`, a real piece of `code`, a before and
after with `compare`). The full list of fields is at the top of `js/works.js`, and Code Realm
is a complete example to copy from.

Two rules worth keeping: only write what is true, and only tell a hard problem you could
explain out loud in an interview.

## Something you cannot name in public yet

This repo is public, so anyone can read anything you push, on any branch. Secret projects go in
`js/works.private.js`, which git ignores. It works the same way. When a project is ready to be
seen, cut its entry out of there and paste it into `js/works.js`. The private file only exists on
the computer it was made on, so keep a copy somewhere safe.

## The commands

```
node tools/build.js                            write every page again
node tools/build.js --private --out _private   a preview for you only, secret projects included
python3 -m http.server 8000                    look at the site: open localhost:8000
node tools/check.js                            look for broken links, missing alt text, long dashes
git add -A && git commit -m "Add My Thing"     save it
git push                                       put it live (only from the main branch)
```

Each word in `steps` picks its own small drawing. The list is in `templates/drawings.js`. A word that
is not there gets its first letter in a frame, so nothing breaks.

Big pictures can have a phone sized copy in `assets/small/`, 880 pixels wide, named after the
original with its folders joined by hyphens. The build finds it by itself. Without one, phones get the full picture. The same goes for clips: put
`my-thing-small.mp4`, 640 pixels wide, next to `my-thing.mp4` and phones get the light one.

One wallpaper runs live in the page itself, Desktop Reef. That is the `inline` line in its `live` block.

The resume link is on hold: `person.links.resume` in `js/works.js` has a `hold` line. While it is there
no button points at the PDF, and /hire/ offers "Print or save as PDF" instead. Replace the PDF, delete the
`hold` line, build, and the buttons come back.

`winterville/index.html` and `desktop-reef/index.html` are made by hand. The build leaves them alone.

If the build stops with an error, it is nearly always a missing comma, or an apostrophe inside
a text: write `it\'s`, or put the text in "double quotes".

One style rule: no dashes used as pauses. Use a full stop, a comma or a colon.

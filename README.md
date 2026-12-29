# Retro Text Machine

Type a word, pick an effect, export it. Terminal-style animated text that runs in the browser.

**[Open the app](https://pedrojaques99.github.io/retro-text-machine/)** · nothing to install

![Preview](preview.gif)

## What it does

- **Effects:** signal wave, digital rain, data stream, typewriter, pixelate, neon pulse, pulse, glitch, rotation, DVD bounce and static.
- **Controls:** font, size, text and background color, speed, intensity, scanlines, scan and glow.
- **Export:** PNG, a 3-second GIF (up to 960 px wide) and a 3-second MP4 at canvas size. Firefox exports WebM instead of MP4.

The export contains what is drawn on the canvas, at the size of your browser window. For a larger file, use a larger window.

## Run it locally

```bash
git clone https://github.com/pedrojaques99/retro-text-machine
cd retro-text-machine
npx serve
```

It uses JavaScript modules, so opening `index.html` straight from the folder does not work. Plain HTML, CSS and JavaScript, no build step.

## Credits

GIF encoding by [gif.js](https://github.com/jnordberg/gif.js). Made by [Visant](https://visant.co).

## License

[MIT](LICENSE)

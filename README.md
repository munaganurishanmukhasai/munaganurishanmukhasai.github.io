# OmniConvert Studio

A private, browser-based image and PDF toolkit. The application runs in your browser and does not upload the files you process.

## Use it

1. Download `OmniConvert_Studio.html`.
2. Open it in a current desktop browser.
3. Choose a tool, add a file, set the options, and select **Start**.
4. Download the result from the results list.

The page is self-contained, including the photo enhancement model. An internet connection is needed to load supporting browser libraries from the configured CDNs. AI enhancement uses WebGPU when available and falls back to WebAssembly.

## Tools

- Convert image formats
- Combine photos into a PDF
- Export PDF pages as images
- Enlarge and enhance photos
- Resize images to a target file size
- Convert audio to WAV, FLAC, MP3, M4A or OGG where the browser supports the encoder

## AI Help

Website tips work without a model download. Visitors can select **Enable general AI**
to ask questions on other topics. This downloads a WebLLM model and requires WebGPU
and sufficient GPU memory. The model runs in the browser and can make mistakes.
Devices without WebGPU can still use the built-in website tips.

## Browser tests

Install Node.js 22 or newer, then run `npm ci`, `npx playwright install chromium` and `npm test`.
The suite generates local image, PDF and audio fixtures and checks each tool in Chromium.
It also runs a mobile viewport with 4× CPU throttling and records low-light and blurred portrait processing times.
These profiles are simulations. Actual phone and laptop performance depends on the browser, GPU, memory and power settings.
GitHub Actions runs the suite on pull requests and pushes to the configured branches.

To run the test page locally, use `npm run test:serve` and open `http://127.0.0.1:4173/test?run=1`.
The test portrait is a NASA photograph of Eileen Collins from the [scikit-image sample dataset](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut).

## Privacy

Files selected for conversion and enhancement are processed locally in your browser. The page loads supporting code libraries from public CDNs; the files you select are not sent to those services by the app.

## License

Released under the MIT License. See [LICENSE](LICENSE).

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

Ask AI runs a quantized Qwen model in a background CPU/WASM worker.
The first question downloads approximately 800 MB of model data and can take
several minutes. Subsequent questions reuse the loaded model. WebGPU is not required.
The browser needs enough memory and storage. Small local models can make mistakes.
The model is downloaded from Hugging Face and questions are processed on the device.

Run `npm run test:ai` for an optional real CPU-only inference test. This also
downloads the model. The normal browser tests use a mock and do not download it.

The bundled Transformers.js 3.8.1 runtime is distributed under Apache 2.0.
Its license is included in `vendor/transformers/LICENSE`.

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

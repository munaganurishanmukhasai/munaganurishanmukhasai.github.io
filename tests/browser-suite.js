// Runs against the real application in a browser. All fixtures are generated locally.
window.runOmniTests = async function (report = () => {}) {
  const results = [];
  const check = (ok, message) => { if (!ok) throw Error(message); };
  async function test(name, fn) {
    const start = performance.now();
    try {
      await fn();
      results.push({name, ok: true, ms: Math.round(performance.now() - start)});
    } catch (e) {
      results.push({name, ok: false, error: String(e.message || e), ms: Math.round(performance.now() - start)});
    }
    report(results[results.length - 1]);
  }
  const canvas = cv(128, 96), paint = ctx(canvas);
  paint.fillStyle = '#c89465'; paint.fillRect(0, 0, 128, 96);
  for (let i = 0; i < 128; i += 4) {
    paint.fillStyle = i % 8 ? '#51789a' : '#e0c080';
    paint.fillRect(i, 8, 2, 80);
  }
  const image = new File([await toB(canvas, 'image/png')], 'sample.png', {type: 'image/png'});
  async function run(key, input, options = {}) {
    setTool(key);
    for (const [id, value] of Object.entries(options)) {
      const el = document.getElementById(id);
      check(el, 'Missing option ' + id);
      el.value = value;
    }
    files = input;
    await document.querySelector('#go').onclick();
    check(out.length > 0, key + ': ' + document.querySelector('#st').textContent);
    return out.slice();
  }
  await test('Image formats', async () => {
    for (const format of ['jpg', 'png', 'webp', 'gif', 'svg', 'tiff']) {
      const [result] = await run('convert', [image], {fmt: format});
      check(result.blob.size > 20, 'Empty ' + format);
    }
  });
  let pdf;
  await test('Images to PDF', async () => {
    [pdf] = await run('topdf', [image, image], {ps: 'a4'});
    check((await pdf.blob.slice(0, 5).text()) === '%PDF-', 'Invalid PDF header');
  });
  await test('PDF to images', async () => {
    check(pdf, 'PDF fixture unavailable');
    const input = new File([pdf.blob], 'sample.pdf', {type: 'application/pdf'});
    for (const format of ['png', 'jpg', 'webp', 'tiff']) {
      const pages = await run('pdfimg', [input], {fmt: format, dpi: '100'});
      check(pages.length === 2 && pages.every(p => p.blob.size > 20), 'Missing ' + format + ' pages');
    }
  });
  await test('Photo file size', async () => {
    const [larger] = await run('size', [image], {md: 'inc', kb: '100'});
    check(larger.blob.size >= 100 * 1024, 'Increase did not reach target');
    const [smaller] = await run('size', [image], {md: 'dec', kb: '20'});
    check(smaller.blob.size <= 20 * 1024, 'Decrease exceeded target');
  });
  await test('PDF file size', async () => {
    check(pdf, 'PDF fixture unavailable');
    const input = new File([pdf.blob], 'sample.pdf', {type: 'application/pdf'});
    const [larger] = await run('size', [input], {md: 'inc', kb: '100'});
    check(larger.blob.size >= 100 * 1024, 'PDF increase did not reach target');
  });
  await test('Audio WAV and FLAC', async () => {
    const count = 4410, bytes = new ArrayBuffer(44 + count * 2), view = new DataView(bytes);
    const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
    text(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, 44100, true); view.setUint32(28, 88200, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data');
    view.setUint32(40, count * 2, true);
    for (let i = 0; i < count; i++) view.setInt16(44 + i * 2, 9000 * Math.sin(i * 2 * Math.PI * 440 / 44100), true);
    const audio = new File([bytes], 'tone.wav', {type: 'audio/wav'});
    for (const format of ['wav', 'flac']) {
      const [result] = await run('audio', [audio], {afmt: format});
      check(result.blob.size > 44, 'Empty ' + format);
    }
  });
  await test('Photo enhancement and comparison', async () => {
    const [result] = await run('enhance', [image], {rsz: '2', ofmt: 'png'});
    check(result.compare && result.compare.before && result.compare.after, 'Missing comparison');
    const bitmap = await createImageBitmap(result.blob);
    check(bitmap.width === 256 && bitmap.height === 192, 'Incorrect output dimensions');
    bitmap.close();
  });
  canvas.width = canvas.height = 0;
  return results;
};

// Timings include model initialization when the engine has not yet been used.
window.benchmarkPhoto = async function (condition = 'low-light') {
  const start = performance.now();
  const response = await fetch('/tests/fixtures/astronaut.png');
  if (!response.ok) throw Error('Benchmark image unavailable');
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = cv(256, 256);
  if (condition === 'blurred') ctx(canvas).filter = 'blur(2px)';
  ctx(canvas).drawImage(bitmap, 0, 0, 256, 256);
  ctx(canvas).filter = 'none';
  bitmap.close();
  if (condition === 'low-light') {
    const pixels = ctx(canvas).getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      for (let c = 0; c < 3; c++) pixels.data[i + c] *= .55;
    }
    ctx(canvas).putImageData(pixels, 0, 0);
  }
  const kind = await classifyPhoto(canvas);
  const result = await enhanceTiled(canvas, canvas.width * 2, canvas.height * 2, .4, kind, () => {});
  const elapsed = Math.round(performance.now() - start);
  if (result.canvas) result.canvas.width = result.canvas.height = 0;
  canvas.width = canvas.height = 0;
  return {ms: elapsed, classification: kind, fixture: 'NASA astronaut', condition, output: '2×'};
};

if (new URLSearchParams(location.search).has('run')) {
  addEventListener('load', async () => {
    const log = document.createElement('pre');
    Object.assign(log.style, {position: 'fixed', inset: '0', zIndex: 2147483647,
      background: 'white', color: 'black', padding: '20px', overflow: 'auto'});
    document.body.append(log);
    try {
      const results = await window.runOmniTests(r => {
        log.textContent += (r.ok ? 'PASS ' : 'FAIL ') + r.name + ' ' + r.ms + 'ms ' + (r.error || '') + '\n';
      });
      log.textContent += 'Benchmark ' + JSON.stringify(await window.benchmarkPhoto()) + '\n';
      log.textContent += results.every(r => r.ok) ? 'ALL PASS' : 'FAILURES ABOVE';
    } catch (e) { log.textContent += 'ERROR ' + e.message; }
  });
}

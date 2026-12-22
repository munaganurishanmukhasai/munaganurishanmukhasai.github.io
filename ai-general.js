// The model runs in a CPU/WASM worker. Download only after a question or a load click.
(() => {
  const button = document.getElementById('ai-enable');
  const status = document.getElementById('ai-status');
  let worker, loading, ready = false, current = null, queue = Promise.resolve();
  const history = [];
  function reset(error) {
    if (current) { current.reject(error); current = null; }
    worker?.terminate();
    worker = null;
    ready = false;
    loading = null;
    button.hidden = false;
    button.disabled = false;
  }
  function ensureWorker() {
    if (worker) return;
    worker = new Worker(new URL('./ai-worker.js', document.baseURI), {type: 'module'});
    worker.onmessage = ({data}) => {
      if (data.type === 'progress') {
        status.textContent = 'Downloading AI model… ' + data.percent + '%';
      } else if (data.type === 'text') {
        current?.onText?.(data.text);
      } else if (data.type === 'error') {
        reset(Error(data.message));
      } else if (data.type === 'ready' || data.type === 'done') {
        const task = current;
        current = null;
        task?.resolve();
      }
    };
    worker.onerror = () => reset(Error('The AI worker could not start.'));
  }
  function rpc(type, messages, onText) {
    return new Promise((resolve, reject) => {
      try {
        ensureWorker();
        current = {resolve, reject, onText};
        worker.postMessage({type, messages});
      } catch (error) { reset(error); reject(error); }
    });
  }
  function load() {
    if (ready) return Promise.resolve();
    if (!loading) {
      button.disabled = true;
      status.textContent = 'Loading AI on your device…';
      loading = rpc('load').then(() => {
        ready = true;
        status.textContent = 'AI is ready. Answers run on your device.';
        button.hidden = true;
      }).catch(error => {
        reset(error);
        button.disabled = false;
        status.textContent = 'Could not load AI. Check your internet connection and available storage, then retry.';
        throw error;
      });
    }
    return loading;
  }
  button.addEventListener('click', () => { load().catch(() => {}); });
  window.generalAI = {
    get ready() { return ready; },
    ask(question, context, bubble, openTool) {
      bubble.setAttribute('aria-busy', 'true');
      bubble.textContent = ready ? 'Thinking…' : 'Loading AI on your device…';
      queue = queue.then(async () => {
        try {
          await load();
          const messages = [
            {role: 'system', content: context},
            ...history.slice(-4),
            {role: 'user', content: question}
          ];
          let answer = '';
          await rpc('answer', messages, text => {
            answer += text;
            bubble.textContent = answer.replace(/\[\[\w+\]\]/g, '').trim() || 'Thinking…';
          });
          const tag = answer.match(/\[\[(convert|topdf|pdfimg|enhance|size)\]\]/);
          bubble.textContent = answer.replace(/\[\[\w+\]\]/g, '').trim() || 'The model returned no answer. Please try again.';
          if (tag) openTool(tag[1]);
          if (answer.trim()) history.push({role: 'user', content: question}, {role: 'assistant', content: answer});
        } catch (error) {
          bubble.textContent = 'AI could not finish this answer. Check your connection and available device memory, then send your question again.';
        } finally { bubble.setAttribute('aria-busy', 'false'); }
      }).catch(() => {});
    }
  };
})();

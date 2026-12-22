// Optional on-device general Q&A. Loading the model requires a user click.
(() => {
  const button = document.getElementById('ai-enable');
  const status = document.getElementById('ai-status');
  let engine = null, loading = false;
  const model = 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC';
  const history = [];
  window.generalAI = {
    get ready() { return !!engine; },
    async answer(question, context, onText) {
      const messages = [
        {role: 'system', content: context},
        ...history.slice(-6),
        {role: 'user', content: question}
      ];
      const stream = await engine.chat.completions.create({
        messages, stream: true, temperature: 0.6, max_tokens: 350
      });
      let text = '';
      for await (const chunk of stream) {
        text += chunk.choices[0]?.delta?.content || '';
        onText(text);
      }
      if (!text.trim()) throw Error('The model returned an empty answer.');
      history.push({role: 'user', content: question}, {role: 'assistant', content: text});
      return text;
    }
  };
  button.addEventListener('click', async () => {
    if (loading || engine) return;
    if (!navigator.gpu) {
      status.textContent = 'General AI needs a browser and device with WebGPU. Website tips are still available.';
      return;
    }
    loading = true;
    button.disabled = true;
    status.textContent = 'Loading the on-device AI model…';
    try {
      const {CreateMLCEngine} = await import('https://esm.run/@mlc-ai/web-llm@0.2.89');
      engine = await CreateMLCEngine(model, {
        initProgressCallback: p => { status.textContent = p.text || 'Loading AI…'; }
      });
      status.textContent = 'General AI is ready on this device.';
      button.hidden = true;
    } catch (error) {
      status.textContent = 'Could not load general AI. Check your connection and available GPU memory, then try again.';
      button.disabled = false;
    } finally { loading = false; }
  });
})();

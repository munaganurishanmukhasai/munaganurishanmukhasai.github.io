// Keep CPU inference off the UI thread. No WebGPU device is required.
import {env, pipeline, TextStreamer} from './vendor/transformers/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;
env.backends.onnx.wasm.wasmPaths = new URL('./vendor/transformers/', import.meta.url).href;

let generator;
async function load() {
  if (!generator) {
    generator = await pipeline('text-generation', 'onnx-community/Qwen2.5-0.5B-Instruct', {
      device: 'wasm', dtype: 'q4',
      progress_callback: event => {
        if (event.status === 'progress' && event.file?.includes('.onnx')) {
          self.postMessage({type: 'progress', percent: Math.round(event.progress || 0)});
        }
      }
    });
  }
}
self.onmessage = async ({data}) => {
  try {
    if (data.type === 'load') {
      await load();
      self.postMessage({type: 'ready'});
    } else if (data.type === 'answer') {
      if (!generator) throw Error('AI is not loaded.');
      const streamer = new TextStreamer(generator.tokenizer, {
        skip_prompt: true, skip_special_tokens: true,
        callback_function: text => self.postMessage({type: 'text', text})
      });
      await generator(data.messages, {
        max_new_tokens: 192, do_sample: false, repetition_penalty: 1.1, streamer
      });
      self.postMessage({type: 'done'});
    }
  } catch (error) {
    self.postMessage({type: 'error', message: String(error.message || error)});
  }
};

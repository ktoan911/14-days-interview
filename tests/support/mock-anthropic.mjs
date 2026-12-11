// Test double for the Anthropic Messages API (used only by automated tests via
// ANTHROPIC_BASE_URL). It checks the request shape our adapter sends and
// returns deterministic tool_use output. Behaviour triggers inside the
// learner answer: "SLOW" (sleeps past the timeout), "FAIL500", "BADJSON".
import { createServer } from 'node:http';

export function startMockAnthropic({ port = 0, delayMs = 0 } = {}) {
  const requests = [];
  const controls = { mode: null }; // 'slow' | '500' | null
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (req.headers['x-api-key'] !== 'test-key') return send(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
    if (!req.headers['anthropic-version']) return send(400, { type: 'error', error: { type: 'invalid_request_error', message: 'anthropic-version required' } });
    if (req.method === 'GET' && req.url.startsWith('/v1/models/')) {
      const id = decodeURIComponent(req.url.slice('/v1/models/'.length));
      if (id !== 'mock-model') return send(404, { type: 'error', error: { type: 'not_found_error', message: `model: ${id}` } });
      return send(200, { type: 'model', id, display_name: 'Mock Model' });
    }
    if (req.method !== 'POST' || req.url !== '/v1/messages') return send(404, { type: 'error', error: { type: 'not_found_error', message: 'nope' } });
    const body = JSON.parse(raw);
    requests.push(body);
    const tool = body.tools?.[0];
    if (!body.model || !body.max_tokens || body.tool_choice?.type !== 'tool' || body.tool_choice?.name !== tool?.name) {
      return send(400, { type: 'error', error: { type: 'invalid_request_error', message: 'bad request shape' } });
    }
    const user = body.messages?.[0]?.content || '';
    const answer = (user.split('<learner_answer>')[1] || user.split('<candidate_question>')[1] || '');
    if (answer.includes('SLOW') || controls.mode === 'slow') await new Promise((r) => setTimeout(r, 70000));
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (answer.includes('FAIL500') || controls.mode === '500') return send(500, { type: 'error', error: { type: 'api_error', message: 'boom' } });
    let input;
    if (tool.name === 'clarify_requirement') {
      input = /approach|hint|data structure/i.test(answer)
        ? { refused: true, answer_en: 'I cannot share that during the interview.' }
        : { refused: false, answer_en: 'Yes, the list can be empty; return None in that case.' };
    } else if (answer.includes('BADJSON')) {
      input = { verdict: 'amazing', criteria: 'x' };
    } else {
      const ids = [...user.matchAll(/^- ([a-z_]+) \(max (\d+)\)/gm)].map((m) => ({ id: m[1], max: Number(m[2]) }));
      const correct = /O\(n\)|return counts|seen|correct/i.test(answer);
      input = {
        verdict: correct ? 'correct' : 'incorrect',
        criteria: ids.map((c, i) => ({ id: c.id, score: i === ids.length - 1 && !correct ? null : correct ? c.max : Math.floor(c.max / 3), rationale_vi: 'Nhận xét thử nghiệm.' })),
        explanation_vi: correct ? 'Giải thích đúng trọng tâm.' : 'Chưa nêu đúng ý chính.',
        correction_vi: correct ? 'Nêu rõ n là gì.' : 'Hãy đếm số lần vòng lặp chạy.',
        code_review_vi: '',
        next_action: correct ? 'continue' : 'retry',
        english_improvement_en: 'Let n be the number of elements.',
        english_note_vi: '',
      };
    }
    send(200, { id: 'msg_test', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'tool_use', id: 'toolu_test', name: tool.name, input }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } });
  });
  return new Promise((resolve) => {
    server.keepAliveTimeout = 1000;
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port, requests, controls, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) }));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = await startMockAnthropic({ port: Number(process.env.PORT || 4010), delayMs: Number(process.env.MOCK_DELAY_MS || 0) });
  console.log(`mock anthropic on ${m.port}`);
}

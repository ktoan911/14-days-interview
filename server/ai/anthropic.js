// Anthropic provider: a real server-side call to the Messages API
// (POST {base}/v1/messages) with a forced tool call so the model returns
// structured JSON. The official SDK could not be installed in the build
// environment, so this uses the documented HTTP API directly (see README).
import { AppError } from '../http.js';

function providerError(status, body) {
  const type = body?.error?.type || '';
  const msg = String(body?.error?.message || '');
  if (status === 401 || type === 'authentication_error') {
    return new AppError(502, 'ai_auth', 'Khóa API của nhà cung cấp AI không hợp lệ hoặc đã bị thu hồi. Kiểm tra ANTHROPIC_API_KEY.', { retryable: false });
  }
  if (status === 403 || type === 'permission_error') {
    return new AppError(502, 'ai_permission', 'Khóa API không có quyền dùng mô hình đã cấu hình.', { retryable: false });
  }
  if (status === 404 || type === 'not_found_error' || /model/i.test(msg) && status === 400) {
    return new AppError(502, 'ai_model_unavailable', 'Mô hình trong AI_MODEL không tồn tại hoặc không khả dụng với khóa này.', { retryable: false });
  }
  if (status === 429 || type === 'rate_limit_error') {
    return new AppError(429, 'ai_rate_limited', 'Nhà cung cấp AI đang giới hạn tần suất. Bài đã lưu; hãy thử chấm lại sau ít phút.', { retryable: true });
  }
  if (status === 529 || type === 'overloaded_error' || status >= 500) {
    return new AppError(503, 'ai_unavailable', 'Dịch vụ AI tạm thời quá tải hoặc lỗi. Bài đã lưu; hãy thử chấm lại.', { retryable: true });
  }
  return new AppError(502, 'ai_bad_request', 'Yêu cầu tới dịch vụ AI bị từ chối.', { retryable: false });
}

export function createAnthropicClient(aiCfg) {
  const headers = {
    'x-api-key': aiCfg.apiKey,
    'anthropic-version': aiCfg.version,
    'content-type': 'application/json',
  };

  async function send(path, init, timeoutMs) {
    try {
      return await fetch(`${aiCfg.baseUrl}${path}`, { ...init, headers, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') {
        throw new AppError(504, 'ai_timeout', 'Dịch vụ AI không phản hồi kịp. Bài đã lưu; bấm "Chấm lại" để thử lần nữa.', { retryable: true });
      }
      throw new AppError(503, 'ai_unreachable', 'Không kết nối được dịch vụ AI. Bài đã lưu; hãy thử chấm lại.', { retryable: true });
    }
  }

  return {
    provider: 'anthropic',
    model: aiCfg.model,

    // Returns the validated-later tool input object.
    async callTool({ system, user, tool, maxTokens }) {
      const res = await send(
        '/v1/messages',
        {
          method: 'POST',
          body: JSON.stringify({
            model: aiCfg.model,
            max_tokens: maxTokens || aiCfg.maxOutputTokens,
            system,
            messages: [{ role: 'user', content: user }],
            tools: [tool],
            tool_choice: { type: 'tool', name: tool.name },
          }),
        },
        aiCfg.timeoutMs,
      );
      const text = await res.text();
      let body = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      if (!res.ok) throw providerError(res.status, body);
      const block = Array.isArray(body?.content) ? body.content.find((b) => b?.type === 'tool_use' && b?.name === tool.name) : null;
      if (!block || typeof block.input !== 'object' || block.input === null) {
        const reason = body?.stop_reason === 'max_tokens' ? 'Phản hồi AI bị cắt do giới hạn độ dài.' : 'Phản hồi AI không đúng định dạng.';
        throw new AppError(502, 'ai_invalid_response', `${reason} Bài đã lưu; hãy thử chấm lại.`, { retryable: true });
      }
      return { input: block.input, model: body.model || aiCfg.model, usage: body.usage || null };
    },

    // Real availability check for the status page: GET /v1/models/{model}.
    async checkModel() {
      const res = await send(`/v1/models/${encodeURIComponent(aiCfg.model)}`, { method: 'GET' }, 15000);
      const text = await res.text();
      let body = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
      if (!res.ok) throw providerError(res.status, body);
      return { ok: true, model: body?.id || aiCfg.model, display_name: body?.display_name || null };
    },
  };
}

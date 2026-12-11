// Access to the sanitized public curriculum and to server-only answer specs.
import curriculum from './generated/public-curriculum.js';
import { AppError, ID_RE } from './http.js';

export { curriculum };
export const CURRICULUM_VERSION = curriculum.curriculum_version;

const stepsById = new Map(curriculum.steps.map((s) => [s.id, s]));

export function getStep(stepId) {
  if (typeof stepId !== 'string' || !ID_RE.test(stepId)) throw new AppError(400, 'bad_step', 'Mã bước học không hợp lệ.');
  const step = stepsById.get(stepId);
  if (!step) throw new AppError(404, 'unknown_step', 'Không có bước học này trong nội dung hiện tại.');
  return step;
}

// Returns { variant, specId, kind, rubricId } for the step (and chosen variant).
export function resolveVariant(step, variantId) {
  if (!step.variants) {
    if (variantId && variantId !== step.id) throw new AppError(400, 'bad_variant', 'Bước này không có biến thể đã chọn.');
    return { variant: null, specId: step.id, kind: step.kind, rubricId: step.rubric };
  }
  const id = variantId || step.variants.find((v) => v.is_default)?.variant_id || step.variants[0].variant_id;
  const variant = step.variants.find((v) => v.variant_id === id);
  if (!variant) throw new AppError(400, 'bad_variant', 'Biến thể bài tập không hợp lệ.');
  return { variant, specId: variant.variant_id, kind: variant.kind, rubricId: variant.rubric };
}

export function dayInfo(day) {
  return curriculum.days.find((d) => d.day === day);
}

export function createSpecSource(store) {
  const cache = new Map();
  let localModule = null;
  return async function getSpec(specId) {
    if (cache.has(specId)) return cache.get(specId);
    let spec;
    if (store) {
      spec = await store.serviceRpc('service_get_answer_spec', { p_version: CURRICULUM_VERSION, p_spec_id: specId });
    } else {
      localModule ||= (await import('./generated/private-specs.js')).default;
      spec = localModule[specId] || null;
    }
    if (!spec) throw new AppError(500, 'spec_missing', 'Thiếu dữ liệu chấm cho bước này. Hãy chạy lại supabase/seed/*.sql.');
    cache.set(specId, spec);
    return spec;
  };
}

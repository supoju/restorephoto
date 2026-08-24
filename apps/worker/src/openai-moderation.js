export const MODERATION_MODEL = 'omni-moderation-latest';

export class ModerationError extends Error {
  constructor(code, message = 'moderation unavailable') { super(message); this.name = 'ModerationError'; this.code = code; }
}

export function createModerationAdapter({ apiKey = '', transport } = {}) {
  const usable = Boolean(apiKey) && typeof transport === 'function';
  return {
    readiness: { configured: Boolean(apiKey), usable },
    async check({ image, phase = 'input' } = {}) {
      if (!(image instanceof Uint8Array) && !(image instanceof ArrayBuffer) && !(image instanceof Blob)) throw new ModerationError('invalid_image');
      if (!usable) throw new ModerationError('moderation_unavailable');
      let result;
      try { result = await transport({ model: MODERATION_MODEL, image, phase }); } catch { throw new ModerationError('moderation_unavailable'); }
      if (!result || typeof result.flagged !== 'boolean') throw new ModerationError('moderation_unavailable');
      if (result.flagged) throw new ModerationError('moderation_rejected', 'moderation rejected');
      return { flagged: false };
    },
  };
}

export function moderationReady(adapter) { return Boolean(adapter?.readiness?.usable && typeof adapter.check === 'function'); }

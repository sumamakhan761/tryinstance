import { AiCompletionRequest, AiCompletionResponse, AiProviderKey } from '@instance/types';
import { getProviderAdapter } from './adapters';
import { decryptApiKey } from './crypto';
import { maskPii, sanitizeDmOutput } from './sanitizer';

export interface ConnectorCandidate {
  providerKey: AiProviderKey;
  name?: string | null;
  baseUrl?: string | null;
  encryptedApiKey: string;
  modelId: string;
  organizationId?: string | null;
  fallbackTier: number;
  isActive: boolean;
}

export interface DispatchOptions {
  connectors: ConnectorCandidate[];
  request: AiCompletionRequest;
  systemFallbackKey?: string;
  timeoutMs?: number;
  onFullChainFailure?: (lastError: any) => Promise<void> | void;
}

export class AiGatewayService {
  /**
   * Dispatches completion request through the cascading fallback chain:
   * Tier 1 (Primary) -> Tier 2 (Secondary) -> Tier 3 (Emergency) -> Human Handoff.
   */
  static async dispatchWithFallback(options: DispatchOptions): Promise<AiCompletionResponse> {
    const { connectors, request, systemFallbackKey, onFullChainFailure } = options;

    // 1. Sanitize prompt messages for PII safety
    const sanitizedMessages = request.messages.map((m) => ({
      ...m,
      content: maskPii(m.content),
    }));

    // 2. Build candidates list
    let candidates: Array<{
      providerKey: AiProviderKey;
      name?: string | null;
      baseUrl?: string | null;
      apiKey: string;
      modelId: string;
      organizationId?: string;
    }> = [];

    // Check if node-level override is active
    if (request.overrideProviderKey) {
      const matching = connectors.find((c) => c.providerKey === request.overrideProviderKey && c.isActive);
      const apiKey = matching ? decryptApiKey(matching.encryptedApiKey) : (request.overrideProviderKey === 'groq' ? systemFallbackKey : '');
      if (!apiKey && matching) {
        console.warn(`[AiGateway] Failed to decrypt API key for override provider ${request.overrideProviderKey}`);
      }
      if (apiKey) {
        candidates.push({
          providerKey: request.overrideProviderKey,
          name: matching?.name,
          baseUrl: matching?.baseUrl,
          apiKey,
          modelId: request.overrideModelId || matching?.modelId || 'openai/gpt-oss-120b',
          organizationId: matching?.organizationId || undefined,
        });
      }
    }

    // If no override candidates, use active connectors sorted by fallbackTier
    if (candidates.length === 0) {
      const active = connectors
        .filter((c) => c.isActive)
        .sort((a, b) => (a.fallbackTier || 1) - (b.fallbackTier || 1));

      for (const item of active) {
        const apiKey = decryptApiKey(item.encryptedApiKey);
        if (apiKey) {
          candidates.push({
            providerKey: item.providerKey,
            name: item.name,
            baseUrl: item.baseUrl,
            apiKey,
            modelId: item.modelId,
            organizationId: item.organizationId || undefined,
          });
        } else {
          console.warn(`[AiGateway] Skipping connector ${item.providerKey}: failed to decrypt API key`);
        }
      }
    }

    // 3. Fallback to system Groq if tenant has no active custom keys
    if (candidates.length === 0 && systemFallbackKey) {
      candidates.push({
        providerKey: 'groq',
        apiKey: systemFallbackKey,
        modelId: 'openai/gpt-oss-120b',
      });
    }

    if (candidates.length === 0) {
      throw new Error('No active AI providers configured and no system key available.');
    }

    // 4. Cascading execution loop (capped at 3 providers, timeout clamped 1-15s)
    const boundedCandidates = candidates.slice(0, 3);
    const safeTimeoutMs = Math.min(Math.max(options.timeoutMs || 8000, 1000), 15000);
    let lastError: any = null;
    let fallbackFrom: AiProviderKey | undefined = undefined;

    for (let i = 0; i < boundedCandidates.length; i++) {
      const candidate = boundedCandidates[i];
      const adapter = getProviderAdapter(candidate.providerKey, candidate.baseUrl);

      try {
        const result = await adapter.executeCompletion({
          apiKey: candidate.apiKey,
          modelId: candidate.modelId,
          organizationId: candidate.organizationId,
          messages: sanitizedMessages,
          temperature: request.temperature,
          maxTokens: request.maxTokens,
          timeoutMs: safeTimeoutMs,
        });

        // Strip rogue markdown for Instagram DMs unless JSON is specifically requested
        const isJson = Boolean(request.isStructuredJson || request.responseFormat === 'json_object');
        const cleanText = isJson ? result.text : sanitizeDmOutput(result.text);

        return {
          text: cleanText,
          content: cleanText,
          providerKey: candidate.providerKey,
          modelId: candidate.modelId,
          wasFallback: i > 0,
          fallbackFrom,
          latencyMs: result.latencyMs,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
        };
      } catch (err: any) {
        lastError = err;
        if (!fallbackFrom) {
          fallbackFrom = candidate.providerKey;
        }
        console.warn(`[AiGateway] Tier ${i + 1} (${candidate.providerKey}) failed: ${err?.message || err}. Cascading...`);
      }
    }

    // 5. Complete chain failure -> Human handoff trigger
    if (onFullChainFailure) {
      try {
        await onFullChainFailure(lastError);
      } catch (handoffErr) {
        console.error('[AiGateway] Emergency human handoff handler failed:', handoffErr);
      }
    }

    throw new Error(`All configured AI providers failed in fallback chain: ${lastError?.message || lastError}`);
  }
}

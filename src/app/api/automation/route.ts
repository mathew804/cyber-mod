import { NextResponse } from 'next/server';
import { z } from 'zod';
import { WORKFLOWS, type WorkflowId } from '@/lib/workflows';
import { AutomationInputError, buildNarrativePrompt, runLocalWorkflow } from '@/lib/analyzers/automation';
import type { AiNarrative, AutomationResult } from '@/lib/analyzers/types';
import { getAiConfig, getPublicAiStatus } from '@/lib/ai/config';
import { generateDefensiveSummary } from '@/lib/ai/orchestrator';
import { AIProviderError } from '@/lib/ai/provider';
import { apiError, blockCrossSite, parseJson, rateLimitResponse } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { getCurrentUser } from '@/lib/auth';
import { envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const WORKFLOW_IDS = WORKFLOWS.map((workflow) => workflow.id) as [WorkflowId, ...WorkflowId[]];

const schema = z.object({
  workflow: z.enum(WORKFLOW_IDS),
  input: z.record(z.union([z.string().max(300_000, 'Input is too large.'), z.number(), z.boolean()])),
  useAI: z.boolean().optional().default(true)
});

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);

  const limit = rateLimit(`automation:${user.id}`, envLimit('RATE_LIMIT_AUTOMATION_PER_5MIN', 30), 5 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds, 'You have reached the automation rate limit. Wait a minute and try again.');

  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const { workflow, input, useAI } = parsed.data;

  // Enforce the workflow's required fields on the server, not only in the browser form.
  const workflowSpec = WORKFLOWS.find((item) => item.id === workflow);
  if (!workflowSpec) return apiError('Unknown workflow.', 422);
  for (const field of workflowSpec.fields) {
    if (!field.required) continue;
    const value = input[field.name];
    if (field.type === 'checkbox') {
      if (value !== true) return apiError(`${field.label} is required.`, 422);
      continue;
    }
    if (typeof value !== 'string' || !value.trim()) {
      return apiError(`${field.label} is required.`, 422);
    }
    if (field.type === 'select' && field.options && !field.options.some((option) => option.value === value)) {
      return apiError(`${field.label} has an unsupported value.`, 422);
    }
  }

  let result: AutomationResult;
  try {
    result = runLocalWorkflow(workflow, input);
  } catch (error) {
    if (error instanceof AutomationInputError) return apiError(error.message, 422);
    console.error('[automation] local analyzer failed:', error instanceof Error ? error.message : error);
    return apiError('The local analyzer could not process this input.', 500);
  }

  // Optional AI narrative. The deterministic local result is always preserved and is the source of truth.
  if (useAI) {
    if (!getAiConfig().live) {
      result.ai = {
        mode: 'unavailable',
        error: 'No live AI provider is configured. This result comes from CYBER MOD’s local deterministic rules only.'
      } satisfies AiNarrative;
    } else {
      const prompt = buildNarrativePrompt(workflow, result);
      if (!prompt) {
        result.ai = { mode: 'unavailable', error: 'No AI prompt is defined for this workflow.' };
      } else {
        try {
          const narrative = await generateDefensiveSummary(prompt, request.signal);
          result.ai = narrative
            ? { mode: 'live', provider: narrative.provider, model: narrative.model, summary: narrative.summary }
            : { mode: 'unavailable', error: 'No live AI provider is configured.' };
        } catch (error) {
          if (error instanceof AIProviderError) {
            result.ai = { mode: 'error', error: `${error.message} The local analysis above is still valid.` };
          } else {
            console.error('[automation] AI summary failed:', error instanceof Error ? error.message : error);
            result.ai = { mode: 'error', error: 'The AI summary could not be generated. The local analysis above is still valid.' };
          }
        }
      }
    }
  }

  await logAudit(
    user.id,
    'automation_run',
    {
      workflow,
      risk: result.risk.level,
      aiRequested: useAI,
      aiMode: result.ai?.mode ?? 'off',
      hasReport: Boolean(result.report)
    },
    request
  );

  return NextResponse.json({ result, aiStatus: getPublicAiStatus() });
}

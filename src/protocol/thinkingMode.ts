/** Chat Completions 思考选择的共享语义；具体字段形状仍由厂商适配器决定。 */
import { DEFAULT_REASONING_EFFORT_FIELD } from '../utils/consts';
import type { ChatCompletionRequest } from '../utils/types';
import type { AdapterContext } from './adapter';

export function readThinkingEffort(request: ChatCompletionRequest, context: AdapterContext): string | undefined {
	const value = request[DEFAULT_REASONING_EFFORT_FIELD] ?? context.reasoningEffort;
	return typeof value === 'string' ? value : undefined;
}

export function isThinkingDisabled(effort: unknown): boolean {
	return effort === 'none' || effort === 'off';
}

/** 去掉请求体里的思考强度；字段本来不在时原样返回，不留下没有信息量的日志。 */
export function dropReasoningEffort(
	request: ChatCompletionRequest,
	context: AdapterContext,
	reason: string,
): ChatCompletionRequest {
	if (!(DEFAULT_REASONING_EFFORT_FIELD in request)) {
		return request;
	}
	const { [DEFAULT_REASONING_EFFORT_FIELD]: _dropped, ...body } = request;
	context.logger.debug(`${context.model.id}：已去掉 ${DEFAULT_REASONING_EFFORT_FIELD}（${reason}）`);
	return body;
}

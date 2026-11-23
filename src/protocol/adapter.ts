/**
 * 模型适配器接口：上游协议差异的唯一出口。
 *
 * 差异例如思考开关字段名各异（`enable_thinking` / `thinking` / `reasoning_effort`）、
 * 推理模型不接受 `temperature` 且只认 `max_completion_tokens`。
 *
 * 新增策略：在 `protocol/<supplier>/` 下实现 `ModelAdapter`，加入 registry.ts 的固定顺序列表。
 *
 * 只有确实存在的差异才写成钩子；通用容错（例如各家不同的思维链字段名）由 `reasoning.ts` 统一处理。
 */

import type { Logger } from '../utils/log';
import type { ModelConfig } from '../models/modelConfig';
import type { ChatCompletionRequest } from '../utils/types';

/** 适配器运行上下文。每次请求构造一次，适配器内部应视为只读。 */
export interface AdapterContext {
	/** 本次请求使用的模型配置（含已解析的能力与窗口） */
	readonly model: ModelConfig;
	readonly logger: Logger;
	/** 已校验的模型选择（含 schema 默认值），用于原生思考开关；不强制发送强度字段。 */
	readonly reasoningEffort?: string;
	/** 宿主内部辅助请求（如标题生成），应尽可能关闭思考以降低延迟与开销。 */
	readonly disableThinking?: boolean;
}

/** 模型适配器。全部钩子都是可选的。 */
export interface ModelAdapter {
	/** 唯一标识，用于日志与调试 */
	readonly id: string;
	/** 判断是否由本适配器处理该模型 */
	supports(model: ModelConfig): boolean;
	/**
	 * 历史里的助手消息是否要回填思考内容（`reasoning_content`）：打开后 provider 会把上次响应
	 * 留下的思考文本写回 assistant 消息（见 `provider/replay.ts`）。
	 * 只有确实要求这个字段的上游才该打开。
	 */
	readonly echoReasoningContent?: boolean;
	/** 请求发出前的改写（删除不支持的参数、补网关专属字段）；必须返回请求对象。 */
	transformRequest?(
		request: ChatCompletionRequest,
		context: AdapterContext,
	): ChatCompletionRequest;
}

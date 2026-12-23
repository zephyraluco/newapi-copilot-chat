'use strict';

/**
 * 最小 `vscode` 替身。
 *
 * 被测模块里 `import * as vscode from 'vscode'` 由 esbuild 标成 external，
 * 于是加载时走 `require('vscode')`——测试用这个替身顶上，不必启动扩展宿主。
 *
 * 只实现被测代码真正用到的那部分：部件类、两个枚举、事件与取消错误。
 */

/** 文本部件。`messages.ts` / `tokenizer.ts` 用 `part.value`。 */
class LanguageModelTextPart {
	constructor(value) {
		this.value = value;
	}
}

/** 助手发起的工具调用。 */
class LanguageModelToolCallPart {
	constructor(callId, name, input) {
		this.callId = callId;
		this.name = name;
		this.input = input;
	}
}

/** 工具执行结果。`content` 是部件数组。 */
class LanguageModelToolResultPart {
	constructor(callId, content) {
		this.callId = callId;
		this.content = content;
	}
}

/**
 * 二进制/结构化数据部件。`data` 为 `Uint8Array`，字符串也接受。
 */
class LanguageModelDataPart {
	constructor(data, mimeType) {
		this.data = typeof data === 'string' ? new TextEncoder().encode(data) : data;
		this.mimeType = mimeType;
	}

	static text(value, mimeType) {
		return new LanguageModelDataPart(new TextEncoder().encode(value), mimeType);
	}

	static json(value, mimeType) {
		return new LanguageModelDataPart(new TextEncoder().encode(JSON.stringify(value)), mimeType);
	}
}

/** 角色枚举。与 VS Code 运行时一致，`System` 来自 languageModelSystem proposal。 */
const LanguageModelChatMessageRole = { User: 1, Assistant: 2, System: 3 };

/** 工具选择模式。 */
const LanguageModelChatToolMode = { Auto: 1, Required: 2 };

/** 事件源。`chatProvider` 用它广播模型列表变化。 */
class EventEmitter {
	constructor() {
		this.listeners = [];
		this.event = listener => {
			this.listeners.push(listener);
			return { dispose: () => { } };
		};
	}

	fire(value) {
		for (const listener of this.listeners) {
			listener(value);
		}
	}

	dispose() {
		this.listeners = [];
	}
}

/** VS Code 的取消错误：`name` 是 `Canceled` 而不是 `AbortError`。 */
class CancellationError extends Error {
	constructor() {
		super('Canceled');
		this.name = 'Canceled';
	}
}

/**
 * 日志级别。数值与 VS Code 一致（越大越严重）。
 */
const LogLevel = { Off: 0, Trace: 1, Debug: 2, Info: 3, Warning: 4, Error: 5 };

/** 可释放对象。 */
class Disposable {
	constructor(callOnDispose) {
		this.callOnDispose = callOnDispose;
	}

	dispose() {
		this.callOnDispose?.();
	}
}

/** 假的输出通道：只记下被写入的内容。 */
function createOutputChannel(name) {
	const lines = [];
	const append = (level, message) => { lines.push({ level, message }); };
	return {
		name,
		lines,
		append: message => append('info', message),
		appendLine: message => append('info', message),
		trace: message => append('trace', message),
		debug: message => append('debug', message),
		info: message => append('info', message),
		warn: message => append('warn', message),
		error: message => append('error', message),
		replace() { },
		clear() { lines.length = 0; },
		show() { },
		hide() { },
		dispose() { },
	};
}

/** `LanguageModelError` 的两个工厂方法。 */
class LanguageModelError extends Error {
	constructor(message, code) {
		super(message);
		this.code = code;
	}

	static NoPermissions(message) {
		return new LanguageModelError(message, 'NoPermissions');
	}

	static NotFound(message) {
		return new LanguageModelError(message, 'NotFound');
	}

	static RateLimited(message, retryAfter) {
		const error = new LanguageModelError(message, 'RateLimited');
		error.retryAfter = retryAfter;
		return error;
	}
}

/**
 * 造一个替身。
 *
 * @param {{ thinkingPart?: boolean }} [options] `thinkingPart` 为真时挂上
 *   `LanguageModelThinkingPart`，默认不提供。
 */
function createVscodeStub(options = {}) {
	const stub = {
		LanguageModelTextPart,
		LanguageModelToolCallPart,
		LanguageModelToolResultPart,
		LanguageModelDataPart,
		LanguageModelChatMessageRole,
		LanguageModelChatToolMode,
		EventEmitter,
		CancellationError,
		LanguageModelError,
		LogLevel,
		Disposable,
		window: {
			createOutputChannel,
			showInformationMessage: async () => undefined,
			showWarningMessage: async () => undefined,
			showErrorMessage: async () => undefined,
		},
		Uri: {
			parse: value => ({ toString: () => value }),
		},
	};

	if (options.thinkingPart === true) {
		stub.LanguageModelThinkingPart = class LanguageModelThinkingPart {
			constructor(value, id, metadata) {
				this.value = value;
				this.id = id;
				this.metadata = metadata;
			}
		};
	}

	return stub;
}

module.exports = { createVscodeStub, LogLevel, Disposable, LanguageModelTextPart, LanguageModelToolCallPart, LanguageModelToolResultPart, LanguageModelDataPart, LanguageModelChatMessageRole, LanguageModelChatToolMode };

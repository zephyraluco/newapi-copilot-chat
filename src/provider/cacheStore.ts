import type * as vscode from 'vscode';
import type { CatalogCacheStore, PersistedCatalogSnapshot } from '../application/catalog';
import { isRecord } from '../utils/json';
import type { NewApiModel } from '../utils/types';

/**
 * 用 VS Code `Memento` 持久化模型列表缓存。
 *
 * 只保存原始模型列表与拉取时间，不保存解码后的配置或任何密钥；读取时校验结构，
 * 损坏或旧格式直接当作没有缓存。
 */
export function createMementoCatalogCache(
	memento: vscode.Memento | undefined,
	key: string,
): CatalogCacheStore | undefined {
	if (memento === undefined) {
		return undefined;
	}
	return {
		load(): PersistedCatalogSnapshot | undefined {
			const raw: unknown = memento.get(key);
			if (!isRecord(raw) || typeof raw.fetchedAt !== 'number' || !Number.isFinite(raw.fetchedAt)
				|| !Array.isArray(raw.models)) {
				return undefined;
			}
			const models = raw.models
				.filter((item): item is NewApiModel => isRecord(item) && typeof item.id === 'string')
				.map(item => ({ ...item }));
			return { fetchedAt: raw.fetchedAt, models };
		},
		save(snapshot: PersistedCatalogSnapshot): void {
			void Promise.resolve(memento.update(key, snapshot)).catch(() => undefined);
		},
	};
}

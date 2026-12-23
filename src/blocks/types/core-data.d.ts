/**
 * The editor provides wp.coreData as an external (wp-core-data). The shared
 * node_modules does not include this package's declarations, so describe only
 * the public APIs consumed by SiteMailSettings without changing runtime imports.
 */
declare module "@wordpress/core-data" {
	import type { StoreDescriptor } from "@wordpress/data";

	export const store: StoreDescriptor & { name: "core" };

	/** Site settings may contain strings, numbers or other REST values. */
	export function useEntityProp(
		kind: string,
		name: string,
		prop: string,
		id?: string | number,
	): [unknown, (value: unknown) => void, unknown];
}

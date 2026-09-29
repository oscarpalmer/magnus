import type {Context, Contexts} from '../models';

// #region Instances

function Contexts(this: any): void {
	this.store = new WeakMap<Element, Record<string, Context>>();
}

Contexts.prototype.clear = clearContexts;
Contexts.prototype.connect = connectContext;
Contexts.prototype.disconnect = disconnectContext;
Contexts.prototype.get = getContext;

// #endregion

// #region Functions

function clearContexts(this: Contexts, context: Context): void {
	const names = [context.state.name];
	const elements = [...context.connections];
	const {length} = elements;

	for (let index = 0; index < length; index += 1) {
		disconnectElementFromContexts(this, elements[index], names);
	}
}

function connectContext(this: Contexts, element: Element, context: Context): void {
	let connections = this.store.get(element);

	if (connections?.[context.state.name] != null) {
		return;
	}

	connections ??= Object.create(null) as Record<string, Context>;

	connections[context.state.name] = context;

	context.connections.add(element);

	this.store.set(element, connections);
}

function disconnectContext(this: Contexts, element: Element): void {
	disconnectElementFromContexts(this, element);
}

function disconnectElementFromContexts(
	contexts: Contexts,
	element: Element,
	names?: string[],
): void {
	const connections = contexts.store.get(element);

	if (connections == null) {
		return;
	}

	const keys = names ?? Object.keys(connections);

	for (const key of keys) {
		connections[key]?.connections.delete(element);

		delete connections[key];
	}

	if (Object.keys(connections).length === 0) {
		contexts.store.delete(element);
	}
}

function getContext(this: Contexts, element: Element, name: string): Context | undefined {
	return this.store.get(element)?.[name];
}

// #endregion

// #region Variables

// @ts-expect-error All good, no worries :-)
export const contexts = new Contexts() as Contexts;

// #endregion

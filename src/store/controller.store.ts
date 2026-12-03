import {findRelatives} from '@oscarpalmer/toretto/find';
import {createContext} from '../controller/context';
import {getDataTypes} from '../helpers/data.helper';
import type {Context, ControllerConstructor, Controllers, StoredController} from '../models';
import {contexts} from './context.store';

// #region Instances

function Controllers(this: any): void {
	this.store = new Map<string, StoredController>();
}

Controllers.prototype.attach = attachController;
Controllers.prototype.create = createController;
Controllers.prototype.detach = detachController;
Controllers.prototype.find = findController;
Controllers.prototype.has = hasController;
Controllers.prototype.remove = removeController;

function StoredController(this: any, ctor: ControllerConstructor): void {
	this.ctor = ctor;
	this.instances = new Map<Element, Context>();
	this.types = getDataTypes((ctor as any).types);
}

// #endregion

// #region Functions

function attachController(this: Controllers, name: string, element: Element): void {
	const controller = this.store.get(name);

	if (controller != null && !controller.instances.has(element)) {
		controller.instances.set(element, createContext(name, element, controller));
	}
}

function createController(this: Controllers, name: string, ctor: ControllerConstructor): void {
	this.store.set(name, createStoredController(ctor));
}

export function createStoredController(ctor: ControllerConstructor): StoredController {
	// @ts-expect-error All good, no worries :-)
	return new StoredController(ctor);
}

function detachController(this: Controllers, name: string, element: Element): void {
	const controller = this.store.get(name);

	if (controller?.instances.has(element)) {
		removeInstance(controller, controller.instances.get(element)!);
	}
}

function findController(
	this: Controllers,
	origin: Element,
	name: string,
	id?: string,
): Context | undefined {
	const controller = this.store.get(name);

	if (controller == null) {
		return undefined;
	}

	let found: Element | null;

	if (id == null) {
		found = origin.closest(`[\\:${name}]`) ?? findRelatives(origin, `[\\:${name}]`)[0];
	} else {
		found = origin.ownerDocument.getElementById(id);
	}

	return found == null ? undefined : controller.instances.get(found);
}

function hasController(this: Controllers, name: string): boolean {
	return this.store.has(name);
}

function removeController(this: Controllers, name: string): void {
	const controller = this.store.get(name) as StoredController;

	const instances = [...controller.instances.values()];
	const {length} = instances;

	for (let index = 0; index < length; index += 1) {
		removeInstance(controller, instances[index]);
	}

	this.store.delete(name);
}

function removeInstance(controller: StoredController, context: Context): void {
	context.actions.clear();
	context.data.clear();
	context.targets.clear();

	context.controller.disconnect?.();

	controller.instances.delete(context.state.element);

	contexts.clear(context);

	context.state.element = undefined as never;
}

// #endregion

// #region Variables

// @ts-expect-error All good, no worries :-)
export const controllers = new Controllers() as Controllers;

// #endregion

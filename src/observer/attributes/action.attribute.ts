import type {GenericCallback} from '@oscarpalmer/atoms/models';
import {camelCase} from '@oscarpalmer/atoms/string/case';
import {getEventParameters} from '../../helpers/event.helper';
import {findTarget} from '../../helpers/misc.helper';
import type {
	Context,
	EventAttributeParameters,
	ParsedAttribute,
	PendingAttribute,
} from '../../models';

// #region Types

type CustomAction = {
	callback: GenericCallback;
	event: string;
};

export type HandleParameters = {
	action: string;
	attribute: ParsedAttribute;
	callback: GenericCallback;
	context: Context;
	element: Element;
	event: EventAttributeParameters;
	pending?: PendingAttribute;
	target: EventTarget;
};

type Step = {
	count: number;
	custom?: CustomAction;
	event: EventAttributeParameters;
};

// #endregion

// #region Functions

export function getActionAttributeName(name: string, value?: string | null): string {
	return `${name}${value == null || value.length === 0 ? '' : `/${value}`}`;
}

function handleAction(parameters: HandleParameters): void {
	const {action, context, element, event, target} = parameters;

	if (context.actions.has(action)) {
		context.actions.add(action, target, element);
	} else {
		context.actions.create(
			{
				callback: parameters.callback.bind(context.controller),
				name: action,
				options: event.options,
				type: event.type,
			},
			target,
			element,
		);
	}
}

export function handleActionAttribute(
	context: Context,
	element: Element,
	attribute: ParsedAttribute,
	added: boolean,
	pending: PendingAttribute | undefined,
	action: string,
	custom: CustomAction,
): void;

export function handleActionAttribute(
	context: Context,
	element: Element,
	attribute: ParsedAttribute,
	added: boolean,
	pending?: PendingAttribute,
): void;

export function handleActionAttribute(
	context: Context,
	element: Element,
	attribute: ParsedAttribute,
	added: boolean,
	pending?: PendingAttribute,
	action?: string,
	custom?: CustomAction,
): void {
	if (!added) {
		context.actions.remove(
			action ?? getActionAttributeName(attribute.original.name, attribute.original.value),
			element,
		);

		return;
	}

	const event =
		custom?.callback == null || custom?.event == null
			? getEventParameters(element, attribute)
			: {
					callback: '',
					options: {
						capture: false,
						once: false,
						passive: true,
					},
					type: camelCase(custom?.event),
				};

	if (event != null) {
		stepper(
			context,
			action ?? getActionAttributeName(attribute.original.name, attribute.original.value),
			element,
			attribute,
			{custom, event, count: 0},
			pending,
		);
	}
}

function stepper(
	context: Context,
	action: string,
	element: Element,
	attribute: ParsedAttribute,
	step: Step,
	pending?: PendingAttribute,
): void {
	if (pending?.canceled || context.state.element == null || step.count >= 10) {
		return;
	}

	const {custom, event} = step;
	const {external} = event;

	const callback =
		custom?.callback ?? ((context.controller as any)[event.callback] as (event: Event) => void);

	let target: EventTarget | undefined;

	if (typeof callback === 'function') {
		target = external == null ? element : findTarget(element, external.name, external.identifier);
	}

	if (target == null) {
		step.count += 1;

		requestAnimationFrame(() => {
			stepper(context, action, element, attribute, step, pending);
		});
	} else {
		handleAction({
			action,
			attribute,
			callback,
			element,
			context,
			event,
			pending,
			target,
		});
	}
}

// #endregion

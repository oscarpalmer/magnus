import {
	EXPRESSION_ATTRIBUTES,
	EXPRESSION_ATTRIBUTES_LENGTH,
	PART_DASH,
	PREFIX_CONTROLLER,
	TYPES_ATTRIBUTE,
} from '../constants';
import type {
	ParsedAttribute,
	ParsedAttributeData,
	ParsedAttributeType,
	PendingAttribute,
} from '../models';

// #region Types

type AttributeData = {
	data: ParsedAttributeData;
	matches: [string[], string[] | null | undefined];
	type: ParsedAttributeType;
};

// #endregion

// #region Functions

export function cancelPendingAttribute(element: Element, key: string): void {
	return handlePendingAttribute(element, key, false);
}

function getAttributeData(name: string): AttributeData | undefined {
	if (!name.includes(PREFIX_CONTROLLER) && !name.includes(PART_DASH)) {
		return undefined;
	}

	for (let index = 0; index < EXPRESSION_ATTRIBUTES_LENGTH; index += 1) {
		const matches = EXPRESSION_ATTRIBUTES[index].exec(name);

		if (matches == null) {
			continue;
		}

		const type = TYPES_ATTRIBUTE[index];

		return {
			type,
			data: {
				identifier: matches[2],
				name: matches[1],
			},
			matches: [matches, undefined],
		};
	}

	return undefined;
}

function handlePendingAttribute(element: Element, key: string, get: false): void;

function handlePendingAttribute(element: Element, key: string, get: true): PendingAttribute;

function handlePendingAttribute(element: Element, key: string, get: boolean): unknown {
	let elementAttributes = attributes.get(element);

	if (elementAttributes == null) {
		if (!get) {
			return undefined;
		}

		elementAttributes = new Map();

		attributes.set(element, elementAttributes);
	}

	const attribute = elementAttributes.get(key);

	if (attribute != null) {
		attribute.canceled = true;
	}

	let result: PendingAttribute | undefined;

	if (get) {
		result = {key, canceled: false};

		elementAttributes.set(key, result);
	} else {
		elementAttributes.delete(key);
	}

	return result;
}

export function parseAttribute(name: string, value: string | null): ParsedAttribute | undefined {
	const data = getAttributeData(name);

	return data == null
		? undefined
		: {
				...data,
				original: {name, value},
			};
}

export function getPendingAttribute(element: Element, key: string): PendingAttribute {
	return handlePendingAttribute(element, key, true);
}

// #endregion

// #region Variables

const attributes = new WeakMap<Element, Map<string, PendingAttribute>>();

// #endregion

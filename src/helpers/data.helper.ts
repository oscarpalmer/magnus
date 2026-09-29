import {getNormalizedHex, isHexColor} from '@oscarpalmer/atoms/color';
import {isArrayOrPlainObject, isPlainObject} from '@oscarpalmer/atoms/is';
import type {ArrayOrPlainObject, GenericCallback, PlainObject} from '@oscarpalmer/atoms/models';
import {getNumber} from '@oscarpalmer/atoms/number';
import {getString, parse} from '@oscarpalmer/atoms/string';
import {getDate} from '@oscarpalmer/datum/get';
import {
	EXPRESSION_DATE,
	EXPRESSION_FALSE,
	EXPRESSION_TIME,
	EXPRESSION_TRUE,
	TYPES_DATA,
} from '../constants';
import type {Context, DataType, DataTypes} from '../models';

// #region Functions

export function getDataString(value: unknown, type: DataType): string {
	if (value instanceof Date) {
		return getDateString(value, type);
	}

	return getString(value);
}

export function getDataTypes(input: unknown): DataTypes {
	const types: DataTypes = {};

	if (!isPlainObject(input)) {
		return types;
	}

	const keys = Object.keys(input);
	const {length} = keys;

	for (let index = 0; index < length; index += 1) {
		const key = keys[index];
		const value = input[key];

		if (TYPES_DATA.has(value as never)) {
			types[key] = value as DataType;
		}
	}

	return types;
}

export function getDataValue(type: DataType, value: unknown): unknown {
	return type in transformers ? (transformers[type] as GenericCallback)(value, type) : value;
}

function getBoolean(value: unknown): boolean | undefined {
	if (typeof value === 'boolean') {
		return value;
	}

	if (typeof value === 'number') {
		if (value === 0) {
			return false;
		}

		return value === 1 ? true : undefined;
	}

	if (typeof value !== 'string') {
		return;
	}

	if (EXPRESSION_TRUE.test(value)) {
		return true;
	}

	return EXPRESSION_FALSE.test(value) ? false : undefined;
}

function getColorValue(value: unknown): string | undefined {
	return isHexColor(value) ? `#${getNormalizedHex(value)}` : undefined;
}

function getDateString(value: Date, type: DataType): string {
	const month = pad(value.getMonth() + 1);
	const day = pad(value.getDate());

	const first = `${value.getFullYear()}-${month}-${day}`;

	if (type === 'date') {
		return first;
	}

	const hours = pad(value.getHours());
	const minutes = pad(value.getMinutes());
	const seconds = pad(value.getSeconds());
	const milliseconds = pad(value.getMilliseconds(), 3);

	return `${first}T${hours}:${minutes}:${seconds}.${milliseconds}`;
}

function getDateValue(value: unknown, type: DataType): Date | undefined {
	if (type === 'datetime') {
		return getDate(value);
	}

	if (typeof value === 'string') {
		const [, year, month, day] = EXPRESSION_DATE.exec(value) ?? [];

		if (year != null) {
			return getLocalDate(Number(year), Number(month) - 1, Number(day));
		}
	}

	const date = getDate(value);

	return date == null
		? undefined
		: getLocalDate(date.getFullYear(), date.getMonth(), date.getDate());
}

function getLocalDate(year: number, month: number, day: number): Date {
	const date = new Date(0);

	// `setFullYear` avoids the `new Date(y, m, d)` quirk of mapping years 0–99 to 1900–1999
	date.setFullYear(year, month, day);
	date.setHours(0, 0, 0, 0);

	return date;
}

function getNumberValue(value: unknown): number | undefined {
	const asNumber = getNumber(value);

	return Number.isNaN(asNumber) ? undefined : asNumber;
}

function getObjectValue(value: unknown, type: DataType): ArrayOrPlainObject | undefined {
	const array = type === 'array';
	const actual = typeof value === 'string' ? parse(value) : value;

	if (array) {
		return Array.isArray(actual) ? actual : [];
	}

	return isPlainObject(actual) ? actual : {};
}

function getTime(value: unknown): string | undefined {
	if (value instanceof Date) {
		return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
	}

	if (typeof value === 'number') {
		return value >= 0 && value <= 23 ? `${pad(value)}:00:00` : undefined;
	}

	return parseTime(value);
}

function pad(value?: number | string, padding?: number): string {
	return getString(value ?? '').padStart(padding ?? 2, '0');
}

function parseTime(value: unknown): string | undefined {
	if (typeof value !== 'string') {
		return undefined;
	}

	const [_, hour, minutes, seconds] = EXPRESSION_TIME.exec(value) ?? [];

	return hour == null ? undefined : `${pad(hour)}:${pad(minutes)}:${pad(seconds)}`;
}

export function replaceData(context: Context, value: unknown): void {
	const previous = Object.keys(context.data.value);
	const next = isArrayOrPlainObject(value) ? Object.keys(value) : [];

	for (const key of previous) {
		if (value == null || !next.includes(key)) {
			delete context.data.value[key];
		} else {
			context.data.value[key] = (value as PlainObject)[key];
		}
	}

	for (const key of next) {
		if (!previous.includes(key)) {
			const val = (value as PlainObject)[key];

			if (val != null) {
				context.data.value[key] = val;
			}
		}
	}
}

// #endregion

// #region Variables

const transformers: Partial<Record<DataType, (value: unknown, type: DataType) => unknown>> = {
	array: getObjectValue,
	boolean: getBoolean,
	color: getColorValue,
	date: getDateValue,
	datetime: getDateValue,
	number: getNumberValue,
	object: getObjectValue,
	time: getTime,
};

// #endregion

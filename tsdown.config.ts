import {defineConfig} from 'vite-plus/pack';

const watch = process.argv.includes('--watch');

export default defineConfig({
	clean: !watch,
	copy: [
		{
			from: './dist/index.mjs',
			to: './dist',
			rename: 'magnus.full.mjs',
		},
	],
	deps: {
		resolveDepSubpath: true,
		alwaysBundle: /^@oscarpalmer/,
		onlyBundle: false,
	},
	entry: './src/index.ts',
	ignoreWatch: ['./dist/*'],
	minify: 'dce-only',
});

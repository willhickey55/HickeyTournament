// The artifact viewer sets data-theme="dark" on previews for people in dark mode, which woke up base.css's old dark colors.
// The site is always light, so the preview build switches those rules off. The live build doesn't use this (vite.config.ts).
export const lightOnly = {
  name: 'light-only-preview',
  enforce: 'pre' as const,
  transform: (code: string, id: string) => /\.css($|\?)/.test(id)
    ? { code: code.replace(/\(prefers-color-scheme:\s*dark\)/g, 'not all').replace(/\[data-theme="dark"\]/g, '[data-theme="never"]'), map: null }
    : null,
};

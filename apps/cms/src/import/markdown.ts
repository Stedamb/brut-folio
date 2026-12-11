import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import type { RichTextField, Payload } from 'payload'

// Markdown to the Posts body, converted with the Posts collection's own editor so the result
// only holds nodes that editor (and the site's converters) know about.
export function markdownToPostBody(payload: Payload, markdown: string) {
  const body = payload.collections.posts.config.fields.find((field) => 'name' in field && field.name === 'body') as RichTextField
  return convertMarkdownToLexical({ editorConfig: editorConfigFactory.fromField({ field: body }), markdown })
}

// The `key: value` lines between the `---` fences of an Astro content file. Only flat scalar
// keys are read, which is all the fields the import uses.
export function parseFrontmatter(source: string): { data: Record<string, string>; content: string } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, content: source }
  const data: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z]\w*):\s*(.+?)\s*$/)
    if (!pair) continue
    const quoted = pair[2].match(/^(["'])(.*)\1$/)
    data[pair[1]] = quoted ? quoted[2] : pair[2]
  }
  return { data, content: match[2] }
}

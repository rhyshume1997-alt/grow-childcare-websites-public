// Typographic apostrophes for text that comes from elsewhere (the facts register), so it matches the site's copy:
// you're → you’re, families' children → families’ children. Display only: the wording is unchanged, and quotation
// marks, identifiers and anything that isn't an apostrophe between letters are left alone.
export function typographic(text: string): string {
  return text.replace(/(?<=[A-Za-z])'(?=[A-Za-z])/g, '’').replace(/(?<=[a-z]s)'(?= [a-z])/g, '’');
}

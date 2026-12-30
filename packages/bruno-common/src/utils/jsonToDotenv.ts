export interface DotenvVariable {
  name: string;
  value?: string;
}

/**
 * Quoting strategy based on dotenv parser behavior:
 * - Unquoted: preserves \, ", ' literally. Only # is problematic (starts comment).
 * - Single-quoted: everything is literal. Cannot contain single quotes.
 * - Double-quoted: \n and \r are expanded. A \ before n, r, ", or \ changes
 *   the following character, and a trailing \ escapes the closing quote.
 *
 * Therefore:
 * - Values with actual newlines/carriage returns → double-quote and escape
 *   \, ", newline, and carriage return in one pass
 * - Values with # but no ' → single-quote (literal)
 * - Values with # and ' → backtick-quote or double-quote fallback
 * - Values with leading/trailing whitespace → quote to prevent trimming
 * - Everything else → unquoted (preserves \, ", ' as-is)
 */
// Escape \, ", newline, and carriage return in one pass. Escaping \ first in
// the same replacement keeps a later escape from being consumed by input data.
const escapeDoubleQuotedValue = (value: string): string => {
  return value.replace(/[\\"\n\r]/g, (char) => {
    if (char === '\\') {
      return '\\\\';
    }
    if (char === '"') {
      return '\\"';
    }
    if (char === '\r') {
      return '\\r';
    }
    return '\\n';
  });
};

export const serializeDotenvValue = (value: string): string => {
  // Values with actual newlines or carriage returns must use double quotes
  // since dotenv expands \n and \r only in double-quoted values.
  if (value.includes('\n') || value.includes('\r')) {
    return `"${escapeDoubleQuotedValue(value)}"`;
  }

  // Hash (#) requires quoting — dotenv treats it as comment start in unquoted values
  if (value.includes('#')) {
    // Prefer single quotes (fully literal)
    if (!value.includes('\'')) {
      return `'${value}'`;
    }
    // Fall back to backtick quotes (also fully literal, supports both ' and ")
    if (!value.includes('`')) {
      return `\`${value}\``;
    }
    // Extremely rare: value has #, ', and `. Escape \ before " so a trailing
    // backslash cannot close the quote early.
    const escapedValue = escapeDoubleQuotedValue(value);
    return `"${escapedValue}"`;
  }

  // Leading/trailing whitespace requires quoting — dotenv trims unquoted values
  if (value !== value.trim()) {
    if (!value.includes('\'')) {
      return `'${value}'`;
    }
    if (!value.includes('`')) {
      return `\`${value}\``;
    }
    return `"${value}"`;
  }

  // Everything else can be unquoted — dotenv preserves \, ", ' in unquoted values
  return value;
};

/**
 * Serializes an array of environment variables to .env file format.
 *
 * This is the inverse of dotenvToJson - it converts a variables array
 * back to .env file content that can be parsed by the dotenv package.
 */
export const jsonToDotenv = (variables: DotenvVariable[]): string => {
  if (!Array.isArray(variables)) {
    return '';
  }

  return variables
    .filter((v) => v.name && v.name.trim() !== '')
    .map((v) => `${v.name}=${serializeDotenvValue(v.value || '')}`)
    .join('\n');
};

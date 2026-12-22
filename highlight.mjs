import Prism from "prismjs";
import "prismjs/components/prism-markdown.js";
import "prismjs/components/prism-regex.js";
import { Marked } from "marked";

Prism.languages.sieve = {
  string: { pattern: /"(?:\\.|[^"\\])*"/, greedy: true },
  comment: /#[^\n]*|\/\*[\s\S]*?\*\//,
  attribute: /:[\w-]+/,
  keyword:
    /\b(?:require|if|elsif|else|stop|keep|discard|redirect|reject|fileinto|addflag|setflag|removeflag|set|vacation)\b/i,
  function:
    /\b(?:address|header|body|envelope|allof|anyof|not|exists|size|true|false|hasflag)\b/i,
  number: /\b\d+[KMG]?\b/i,
  punctuation: /[()[\]{},;]/,
};

export function renderGuide(body, file) {
  // The original guides predate language labels on these fences.
  const fallback = file.endsWith("-sieve-filter.md")
    ? "sieve"
    : file === "discord-moderation-regex.md"
      ? "regex"
      : "";
  const parser = new Marked({
    renderer: {
      codespan({ text }) {
        if (!/^#(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(text))
          return false;
        return '<code class="hex-colour" style="--swatch:' + text + '">' + text + '</code>';
      },
      code({ text, lang }) {
        const language =
          !lang || lang === "plaintext" ? fallback : lang.toLowerCase();
        if (
          !language ||
          !Object.hasOwn(Prism.languages, language) ||
          typeof Prism.languages[language] !== "object"
        )
          return false;
        const highlighted = Prism.highlight(
          text,
          Prism.languages[language],
          language,
        );
        return (
          '<pre><code class="language-' +
          language +
          '">' +
          highlighted +
          "\n</code></pre>\n"
        );
      },
    },
  });
  return parser.parse(body);
}

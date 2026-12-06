export function getLanguageName(name) {
  if (!name) return "Plain Text";
  const lower = name.toLowerCase();
  if (lower === "dockerfile" || lower.startsWith("dockerfile.")) return "Dockerfile";
  const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".") + 1) : "";
  const map = {
    js: "JavaScript",
    mjs: "JavaScript",
    cjs: "JavaScript",
    jsx: "React JSX",
    ts: "TypeScript",
    mts: "TypeScript",
    cts: "TypeScript",
    tsx: "React TSX",
    html: "HTML",
    htm: "HTML",
    css: "CSS",
    scss: "SCSS",
    sass: "Sass",
    less: "Less",
    json: "JSON",
    jsonc: "JSON",
    md: "Markdown",
    mdx: "MDX",
    py: "Python",
    java: "Java",
    c: "C",
    cpp: "C++",
    cs: "C#",
    go: "Go",
    rs: "Rust",
    php: "PHP",
    rb: "Ruby",
    sql: "SQL",
    sh: "Shell",
    ps1: "PowerShell",
    bat: "Batch",
    yml: "YAML",
    yaml: "YAML",
    toml: "TOML",
    xml: "XML",
    svg: "SVG",
    txt: "Plain Text",
  };
  return map[ext] || (ext ? ext.toUpperCase() : "Plain Text");
}

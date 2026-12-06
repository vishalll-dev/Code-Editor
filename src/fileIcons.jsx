function getExtensionBadge(name) {
  const lower = name.toLowerCase();

  if (lower === "dockerfile" || lower.startsWith("dockerfile.") || lower === ".dockerignore") {
    return { label: "DK", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)", type: "badge" };
  }
  if (lower.startsWith(".env")) {
    return { label: "ENV", color: "#fde047", bg: "rgba(253, 224, 71, 0.16)", type: "key" };
  }
  if (lower === ".gitignore" || lower === ".gitattributes" || lower === ".gitmodules") {
    return { label: "GIT", color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)", type: "git" };
  }
  if (lower === "package.json" || lower === "package-lock.json" || lower === "tsconfig.json") {
    return { label: "{}", color: "#fbbf24", bg: "rgba(251, 191, 36, 0.16)", type: "badge" };
  }

  const dot = lower.lastIndexOf(".");
  const ext = dot > 0 ? lower.slice(dot + 1) : "";

  switch (ext) {
    case "js":
    case "mjs":
    case "cjs":
      return { label: "JS", color: "#facc15", bg: "rgba(250, 204, 21, 0.16)", type: "badge" };
    case "jsx":
      return { label: "JSX", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)", type: "react" };
    case "ts":
    case "mts":
    case "cts":
      return { label: "TS", color: "#60a5fa", bg: "rgba(96, 165, 250, 0.18)", type: "badge" };
    case "tsx":
      return { label: "TSX", color: "#818cf8", bg: "rgba(129, 140, 248, 0.18)", type: "react" };
    case "html":
    case "htm":
      return { label: "<>", color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)", type: "code" };
    case "css":
      return { label: "#", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)", type: "badge" };
    case "scss":
    case "sass":
    case "less":
      return { label: "#", color: "#f472b6", bg: "rgba(244, 114, 182, 0.16)", type: "badge" };
    case "json":
    case "jsonc":
    case "json5":
      return { label: "{}", color: "#fbbf24", bg: "rgba(251, 191, 36, 0.16)", type: "badge" };
    case "md":
    case "mdx":
      return { label: "M↓", color: "#93c5fd", bg: "rgba(147, 197, 253, 0.16)", type: "badge" };
    case "py":
    case "pyw":
      return { label: "PY", color: "#60a5fa", bg: "rgba(96, 165, 250, 0.16)", type: "badge" };
    case "java":
    case "class":
    case "jar":
      return { label: "JV", color: "#f87171", bg: "rgba(248, 113, 113, 0.16)", type: "badge" };
    case "c":
    case "h":
      return { label: "C", color: "#60a5fa", bg: "rgba(96, 165, 250, 0.16)", type: "badge" };
    case "cpp":
    case "cc":
    case "cxx":
    case "hpp":
      return { label: "C+", color: "#818cf8", bg: "rgba(129, 140, 248, 0.16)", type: "badge" };
    case "cs":
      return { label: "C#", color: "#34d399", bg: "rgba(52, 211, 153, 0.16)", type: "badge" };
    case "go":
      return { label: "GO", color: "#22d3ee", bg: "rgba(34, 211, 238, 0.16)", type: "badge" };
    case "rs":
      return { label: "RS", color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)", type: "badge" };
    case "php":
      return { label: "PHP", color: "#a78bfa", bg: "rgba(167, 139, 250, 0.16)", type: "badge" };
    case "rb":
      return { label: "RB", color: "#fb7185", bg: "rgba(251, 113, 133, 0.16)", type: "badge" };
    case "sql":
    case "db":
    case "sqlite":
      return { label: "DB", color: "#2dd4bf", bg: "rgba(45, 212, 191, 0.16)", type: "db" };
    case "sh":
    case "bash":
    case "zsh":
    case "ps1":
    case "bat":
    case "cmd":
      return { label: ">_", color: "#4ade80", bg: "rgba(74, 222, 128, 0.16)", type: "terminal" };
    case "yml":
    case "yaml":
    case "toml":
    case "ini":
    case "conf":
      return { label: "YML", color: "#f472b6", bg: "rgba(244, 114, 182, 0.16)", type: "gear" };
    case "xml":
      return { label: "</>", color: "#fb923c", bg: "rgba(251, 146, 60, 0.16)", type: "code" };
    case "svg":
      return { label: "SVG", color: "#fbbf24", bg: "rgba(251, 191, 36, 0.16)", type: "image" };
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "ico":
    case "avif":
      return { label: "IMG", color: "#c084fc", bg: "rgba(192, 132, 252, 0.16)", type: "image" };
    case "pdf":
      return { label: "PDF", color: "#f87171", bg: "rgba(248, 113, 113, 0.16)", type: "badge" };
    case "zip":
    case "tar":
    case "gz":
    case "rar":
    case "7z":
      return { label: "ZIP", color: "#eab308", bg: "rgba(234, 179, 8, 0.16)", type: "archive" };
    case "txt":
    case "log":
    case "csv":
      return { label: "TXT", color: "#e2e8f0", bg: "rgba(226, 232, 240, 0.12)", type: "doc" };
    default:
      return {
        label: ext ? ext.slice(0, 3).toUpperCase() : "FILE",
        color: "#cbd5e1",
        bg: "rgba(203, 213, 225, 0.12)",
        type: "doc",
      };
  }
}

export default function FileIcon({ name, kind, isOpen }) {
  if (kind === "directory") {
    return (
      <span className="file-sym folder-sym" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          {isOpen ? (
            <path
              d="M2.5 5.2A1.7 1.7 0 0 1 4.2 3.5h3.6l1.7 1.8h6.3a1.7 1.7 0 0 1 1.7 1.7v1.2H5.2a1.4 1.4 0 0 0-1.35 1.03L2.5 14.5V5.2Zm2.8 4.4h12.2l-1.65 5.7a1.4 1.4 0 0 1-1.35 1H3.1l1.7-5.8a1 1 0 0 1 .5-.9Z"
              fill="#fbbf24"
            />
          ) : (
            <path
              d="M2.5 5.2A1.7 1.7 0 0 1 4.2 3.5h3.6l1.7 1.8h6.3a1.7 1.7 0 0 1 1.7 1.7v7.8a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z"
              fill="#f59e0b"
            />
          )}
        </svg>
      </span>
    );
  }

  const info = getExtensionBadge(name);

  if (info.type === "react") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <circle cx="10" cy="10" r="1.8" fill="currentColor" />
          <ellipse cx="10" cy="10" rx="7.2" ry="2.8" stroke="currentColor" strokeWidth="1.25" />
          <ellipse cx="10" cy="10" rx="7.2" ry="2.8" transform="rotate(60 10 10)" stroke="currentColor" strokeWidth="1.25" />
          <ellipse cx="10" cy="10" rx="7.2" ry="2.8" transform="rotate(120 10 10)" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      </span>
    );
  }

  if (info.type === "code") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <path d="M7.2 6 3.5 10l3.7 4M12.8 6l3.7 4-3.7 4M11 4.5 9 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (info.type === "image") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <rect x="2.8" y="3.5" width="14.4" height="13" rx="2.2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="7" cy="7.5" r="1.3" fill="currentColor" />
          <path d="m4.2 14.2 3.8-3.8 2.6 2.6 2.2-2.2 3 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (info.type === "git") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <circle cx="6" cy="5.2" r="1.7" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="6" cy="14.8" r="1.7" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="14" cy="8.5" r="1.7" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6 7v6.1M6 12.2c0-2.1 8-1 8-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (info.type === "db") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <ellipse cx="10" cy="5.2" rx="5.5" ry="2.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M4.5 5.2v9.6c0 1.2 2.46 2.2 5.5 2.2s5.5-1 5.5-2.2V5.2M4.5 10c0 1.2 2.46 2.2 5.5 2.2s5.5-1 5.5-2.2" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </span>
    );
  }

  if (info.type === "terminal") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <rect x="2.6" y="3.8" width="14.8" height="12.4" rx="2.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="m5.8 7.8 2.8 2.2-2.8 2.2M10 12.5h4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (info.type === "doc") {
    return (
      <span className="file-sym" style={{ color: info.color }} aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <path d="M5 3.2h6.8L15.5 7v9.8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.2a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M7 9.5h6M7 12.5h6M7 15h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  return (
    <span
      className="file-badge"
      style={{ color: info.color, background: info.bg, borderColor: `${info.color}40` }}
      aria-hidden="true"
    >
      {info.label}
    </span>
  );
}

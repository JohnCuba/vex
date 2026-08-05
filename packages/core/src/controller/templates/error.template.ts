const LOGO = `██╗   ██╗███████╗██╗  ██╗
██║   ██║██╔════╝╚██╗██╔╝
██║   ██║█████╗   ╚███╔╝
╚██╗ ██╔╝██╔══╝   ██╔██╗
 ╚████╔╝ ███████╗██╔╝ ██╗
  ╚═══╝  ╚══════╝╚═╝  ╚═╝`;

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] as string);

export const renderErrorPage = (status: number, message: string): string => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${status} — vex</title>
<style>
  * { box-sizing: border-box; }
  html { color-scheme: dark; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #0b0b0c;
    color: #d4d4d4;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  main { text-align: center; }
  pre {
    margin: 0 0 1.5rem;
    color: #7ee787;
    font-size: 0.8rem;
    line-height: 1.2;
  }
  .status { font-size: 2.5rem; color: #f78166; }
  .message { margin-top: 0.5rem; color: #8b949e; }
</style>
</head>
<body>
<main>
<pre>${LOGO}</pre>
<div class="status">${status}</div>
<div class="message">${escapeHtml(message)}</div>
</main>
</body>
</html>
`;

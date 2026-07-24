'use strict';

module.exports = [
  { re: new RegExp("^backend/(uv|poetry)\\.lock$"), message: "This lockfile is generated — regenerate it with your package manager (`uv lock` / `poetry lock`), do not hand-edit it." },
  { re: new RegExp("^frontend/(package-lock\\.json|pnpm-lock\\.yaml|yarn\\.lock)$"), message: "This lockfile is generated — regenerate it with your package manager (`npm install` / `pnpm install` / `yarn`), do not hand-edit it." },
];

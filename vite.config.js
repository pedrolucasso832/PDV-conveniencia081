import { defineConfig } from "vite";

const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
const isGithubPagesBuild = process.env.GITHUB_PAGES === "true";
const githubPagesBase = repositoryName.endsWith(".github.io") ? "/" : `/${repositoryName}/`;

export default defineConfig({
  base: isGithubPagesBuild && repositoryName ? githubPagesBase : "./",
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});

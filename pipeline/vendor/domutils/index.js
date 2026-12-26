// domutils 4 fixes CVE-2026-145164 and CVE-2026-145165 but no longer exports isTag,
// which cheerio 1.2.0 needs through css-select 5. Remove this package and its override
// in pnpm-workspace.yaml once cheerio supports domutils 4.
export * from 'domutils-v4'
export { isTag } from 'domhandler'

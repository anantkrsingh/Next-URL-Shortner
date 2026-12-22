# Roll out unique TinyUR link paths

The redirect routes accept both a link's generated internal code and its optional alias. The new MongoDB index reserves both paths on the same URL record, so another link cannot take either path while a create or edit is in flight. Paths remain case-sensitive; prefixes are normalized to lowercase. The namespace is the same one already used by the shared TinyUR redirect routes, including links also displayed on branded domains.

No alias, short code, destination, or click count is rewritten. The app returns 409 when a path is already taken. It returns 503 for link creation or renames if the required index is missing, rather than accepting potentially conflicting writes.

## Before deploying this change

1. Generate the Prisma client with `npx prisma generate` in this checkout. Load the **intended** database URI from the existing secret store or a local `.env`. The commands below assume it is exported; use `node --env-file=.env …` if needed.
2. Run `node scripts/link-path-index.mjs` for a read-only audit. If it reports collisions, rerun with `--show-conflicts` privately and reconcile the affected records with their owners. Do not send actual customer paths to a public log. The script never chooses which link wins.
3. Back up the `urls` collection. Pause and drain any writers that create links or change/delete their paths, including external/older workers. Redirects and counter updates can stay on. An operator with MongoDB collection-modification and index permissions should run `node scripts/link-path-index.mjs --apply`. The script re-audits, backfills link keys, installs a validator that rejects writes that omit or misstate their keys, then creates the unique index. It refuses to overwrite an unrelated collection validator.
4. Deploy the new app while writes are still paused, then reopen mutations after verifying creation and editing. Do not resume an older app's link writers: they do not maintain the required keys. If the migration fails, keep link mutations paused until it is corrected; rerunning a successful migration is safe.

The index is managed by this migration, not Prisma's schema generator. Do not run `prisma db push` against production without reviewing external indexes and verifying that `urls_public_path_keys_unique` and the collection validator will remain in place. No GitHub Actions or payment configuration is changed by this PR.

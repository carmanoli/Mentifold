# Learning Vault

Learning Vault brings independent study sources into one browser workspace. Each Partial Vault keeps its own hierarchy. A note points to a source ID and relative path, so views can reuse it without copying the original.

## Run locally

Use Node.js 22.12+ and npm. On a fresh checkout, review the lockfile and run `npm ci` to install dependencies. Run `npm run dev` and open http://localhost:3000. Use HTTPS for deployed builds. No keys or service accounts are required.

## Try the demo

1. Open **Vectors.md** under Linear Algebra. Try the exercise before revealing the hint and solution.
2. Write a note with an exam objective and save it. Find it in **Topics** and **Objectives**.
3. Choose **Needs revision**. Check **History** and **Revision**. Choosing **Recalled** clears that revision flag and records another review.
4. Open **Storage.md** under AWS SAA-C03. Save a second note and select the first as related to explore **Related**.

The examples are synthetic. Reviews are self-reported. Creation dates never count as reviews.

## Connect your materials

Select **Add Partial Vault** for each narrow study directory. Grant read access, then choose **Manage source → Index names** to enumerate eligible paths. Repeat to refresh. Duplicate and nested roots are rejected. The browser must support directory picking and persistent handles.

Alternatively, **Import & index local copies** stores selected files in IndexedDB as a flat collection. Choose unique names within each batch. Supported files include Markdown, TXT, JSON, CSV, JS, TS, Python, PNG, JPEG, WebP and PDF. Text previews show up to 32,000 bytes as plain text. PDFs and files over 5 MB are references only.

- **Pause** retains the index. **Reconnect** resumes access and can request permission. Offline sources retain metadata.
- **Clear index** forgets the listing. Imported copies remain until removal.
- **Disconnect** forgets a directory handle and listing. Adding it again creates a new ID. Use Pause to preserve the connection.
- **Remove** forgets the source and local copies. Linked notes remain. Original files are never changed.

## Architecture and privacy

- `src/app` contains the responsive Next.js and React frontend with Tailwind CSS.
- `src/sources` handles read-only traversal and imports. `src/privacy` filters names before traversal and access. Dotfiles, common caches and likely credentials are skipped. Filename rules cannot detect every sensitive document or OS hidden attribute. Only select study material.
- `src/knowledge` defines the workspace records. `src/views` queries them using built-in view definitions.
- `src/storage` saves one versioned IndexedDB snapshot per browser origin. Stale writes fail. Copy any draft before reloading after a conflict. Use small collections.
- `src/gateway` retains configurable learning profiles and requires approval for each model route. The UI has no provider calls, remote sharing, analytics or synchronization.

Browser storage is local and can be cleared or evicted. Keep independent originals. Notes are currently create-only. Portable backups, GitHub sync, custom views, remote tutors and cross-device access remain future work. The sample exercise uses fixed hints.

## Verification

Run `npm test` for synthetic Vitest fixtures, `npm run lint` for ESLint, `npm run typecheck` for route generation and TypeScript, and `npm run build` for the static export. Deploy only `out/`. Keep private material outside `public/` and version control.

# STARBLADE — Canonical source and distribution rules

- **Only active development branch: main.** All accepted changes must be incorporated in main without losing existing approved behavior. Other branches are historical snapshots, backups, or explicitly temporary review branches; they are not alternative production releases. Never wholesale-merge an old Codex snapshot or reset main to a backup.
- **Canonical editable source:** index.html plus assets/ and tools/. The dist/ HTML and GitHub release are generated output, never independently edited.
- **Canonical download:** https://github.com/zxc28tarik/daethlyspacerace2202/releases/download/playable-html-current/Uzay_Yarisi_Guncel_Oynanabilir.html
- Run Downloadable Game HTML after every relevant change. Verify successful publication, source fingerprint, tracked dist SHA256 and release asset digest. The scheduled reconciliation catches GitHub Actions bot commits that do not trigger another push workflow. Scheduled runs may be delayed. Do not claim an unpublished source change is already in the download.
- Keep old branches and pull requests until their changes are classified; do not delete unreviewed work. For conflicts, use the latest explicitly approved user decision, not merely a branch's timestamp.
- Preserve Map1's approved game physics and the restored Codex shared execution paths, the 2026-12-01 visual guide removal, independent Map2, Map2's 175 km and removed overhead patrol, and Map4's existing availability. Do not restore abandoned test or design behavior through a stale snapshot.
- P0 test scripts and audit notes are kept in main; historical reports retain their original source hashes. Current QA must be rerun against current main. A package build is not a browser/gameplay acceptance.
- Before reporting a task complete, report main commit, distribution identity and any failures or unmerged valid work. Record decision and verification in main.

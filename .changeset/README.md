# Changesets

Run `pnpm changeset` in a pull request that changes `@izzyjs/ui`, pick the bump (patch, minor or major) and describe the change for people who use the package. The file it writes goes in the same pull request.

After the merge to `main`, the Release workflow opens or updates a "chore: version packages" pull request with the new version and the changelog. Merging that pull request publishes the package to npm.

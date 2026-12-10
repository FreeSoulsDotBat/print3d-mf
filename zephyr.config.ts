// Zephyr declarative configuration, shared by every app in this monorepo
// (Zephyr searches upward from each app; the nearest config file wins).
// Docs: https://docs.zephyr-cloud.io/reference/declarative-configuration
export default {
  // Zephyr infers the organization from the Git remote owner (FreeSoulsDotBat);
  // deploy every app under the "truthsforge" organization instead.
  org: 'truthsforge',
  // Keep tag/environment URLs (e.g. print3d-quote@production) in the built host, so moving an
  // environment to another remote version is picked up WITHOUT rebuilding the host.
  // See specs/001-3d-print-quote/research.md (R9).
  dependencyUrlMode: 'selector',
};

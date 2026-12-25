// How the program counts who needs a web developer. The numbers come from the program itself: scripts/build-meridian-needs.mjs
export const weightOf = (M, k, sphere) => M.weight[k] * (M.fit[k]?.[1].includes(sphere) ? M.fit[k][0] : 1);
export function scoreOf(M, on, sphere = "", reach = 1.1, net = false) {
  const has = (k) => on.has(k) && (!M.only[k] || M.only[k].includes(sphere)), worth = (k) => (has(k) ? weightOf(M, k, sphere) : 0), sum = (l) => l.reduce((n, k) => n + worth(k), 0);
  const state = M.state.filter(has).sort((a, b) => M.weight[b] - M.weight[a])[0], none = ["page", "nosite", "guess", "dir"].includes(state);
  const parts = state ? [M.weight[state], none ? 0 : Math.min(12, sum(["free", "maker", "mail"]))] : [Math.min(70, sum(M.age) + (M.age.filter(has).length > 2 ? 10 : 0)), Math.min(50, sum(M.fault)), Math.min(25, sum(M.craft)), Math.min(34, sum(M.work))];
  const base = parts.reduce((a, b) => a + b, 0);
  const pull = M.pull[sphere] ?? 1, chain = net ? 0.35 : 1;
  // the reasons, the weightiest first
  const why = [...(state ? [state] : [...M.fault, ...M.age, ...M.craft.filter((k) => k !== "mail"), ...M.work].filter(has).sort((a, b) => M.weight[b] - M.weight[a])), ...(has("mail") && !none ? ["mail"] : [])];
  return { score: Math.min(100, Math.round(base * pull * chain * reach)), base, parts: parts.filter(Boolean), pull, chain, state, why };
}

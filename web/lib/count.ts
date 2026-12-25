// lib/results reads files, so browser code can't import its formatter.
export const num = (value: number) => value.toLocaleString("en-IN");
export const votes = (value: number) => `${num(value)} ${value === 1 ? "vote" : "votes"}`;

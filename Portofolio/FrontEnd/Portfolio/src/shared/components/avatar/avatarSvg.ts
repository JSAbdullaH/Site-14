import { GLASSES, GRIDS, PALETTE, TEAMS } from "./avatarData";
import type { AvatarId, TeamId } from "./avatarData";

export type AvatarLook = {
  avatar: AvatarId;
  glasses?: boolean;
  team?: TeamId | null;
};

const OUTLINE = "#";

function cells({ avatar, glasses, team }: AvatarLook) {
  const rows = GRIDS[avatar].map((row) => row.split(""));
  if (glasses) {
    for (const [r, c, ch] of GLASSES) rows[r][c] = ch;
  }
  if (!team) return rows;
  const pad = rows.map((row) => [".", ...row, "."]);
  const blank = () => Array(pad[0].length).fill(".");
  const grid = [blank(), ...pad, blank()];
  const filled = (r: number, c: number) =>
    r >= 0 && r < grid.length && c >= 0 && c < grid[0].length && grid[r][c] !== "." && grid[r][c] !== OUTLINE;
  return grid.map((row, r) =>
    row.map((ch, c) =>
      ch === "." && (filled(r - 1, c) || filled(r + 1, c) || filled(r, c - 1) || filled(r, c + 1)) ? OUTLINE : ch,
    ),
  );
}

export function avatarSvg(look: AvatarLook, scale = 4) {
  const grid = cells(look);
  const colors: Record<string, string> = { ...PALETTE, [OUTLINE]: look.team ? TEAMS[look.team].color : "transparent" };
  const paths: Record<string, string[]> = {};
  grid.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      const ch = row[c];
      if (ch === ".") {
        c += 1;
        continue;
      }
      let e = c;
      while (e + 1 < row.length && row[e + 1] === ch) e += 1;
      (paths[ch] ??= []).push(`M${c} ${r}h${e - c + 1}v1h-${e - c + 1}z`);
      c = e + 1;
    }
  });
  const w = grid[0].length;
  const h = grid.length;
  const body = Object.entries(paths)
    .map(([ch, d]) => `<path fill="${colors[ch] ?? "#000"}" d="${d.join("")}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

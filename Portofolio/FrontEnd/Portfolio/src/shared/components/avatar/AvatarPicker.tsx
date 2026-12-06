import PixelAvatar from "./PixelAvatar";
import { AVATAR_IDS, AVATAR_LABELS, TEAMS, TEAM_IDS } from "./avatarData";
import type { AvatarId, TeamId } from "./avatarData";

export type AvatarChoice = {
  avatar: AvatarId | null;
  glasses: boolean;
  team: TeamId | null;
};

type Props = {
  value: AvatarChoice;
  onChange: (next: AvatarChoice) => void;
};

export default function AvatarPicker({ value, onChange }: Props) {
  const set = (patch: Partial<AvatarChoice>) => onChange({ ...value, ...patch });

  return (
    <fieldset className="mb-5 grid gap-3">
      <legend className="mb-2 text-sm font-medium">Floor character</legend>

      <div role="radiogroup" aria-label="Floor character" className="grid grid-cols-6 gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={value.avatar === null}
          onClick={() => set({ avatar: null })}
          className={[
            "flex h-20 items-center justify-center rounded-lg border text-xs text-muted-foreground",
            value.avatar === null ? "border-primary bg-primary/10" : "border-input hover:bg-secondary/60",
          ].join(" ")}
        >
          None
        </button>
        {AVATAR_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value.avatar === id}
            aria-label={AVATAR_LABELS[id].en}
            title={AVATAR_LABELS[id].en}
            onClick={() => set({ avatar: id })}
            className={[
              "flex h-20 items-center justify-center rounded-lg border",
              value.avatar === id ? "border-primary bg-primary/10" : "border-input hover:bg-secondary/60",
            ].join(" ")}
          >
            <PixelAvatar avatar={id} glasses={value.glasses} scale={3} />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value.glasses}
            disabled={value.avatar === null}
            onChange={(e) => set({ glasses: e.target.checked })}
          />
          Glasses
        </label>
      </div>

      <div className="grid gap-2 pt-1">
        <span className="text-sm text-muted-foreground">Team outline</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TEAM_IDS.map((id) => (
            <label key={id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={value.team === id}
                onChange={(e) => set({ team: e.target.checked ? id : null })}
                style={{ accentColor: TEAMS[id].color }}
              />
              <span className="size-3 rounded-sm" style={{ background: TEAMS[id].color }} aria-hidden="true" />
              {TEAMS[id].en}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

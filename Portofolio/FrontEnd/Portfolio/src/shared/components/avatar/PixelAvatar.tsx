import { avatarSvg } from "./avatarSvg";
import type { AvatarLook } from "./avatarSvg";

type Props = AvatarLook & {
  scale?: number;
  className?: string;
  label?: string;
};

export default function PixelAvatar({ avatar, glasses, team, scale = 4, className, label }: Props) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      className={["inline-block leading-none", className].filter(Boolean).join(" ")}
      dangerouslySetInnerHTML={{ __html: avatarSvg({ avatar, glasses, team }, scale) }}
    />
  );
}

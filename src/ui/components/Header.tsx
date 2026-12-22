import { isOnWeb } from "../share.ts";
import { Icon } from "./Icon.tsx";

export function Header({ onShare }: { onShare: () => void }) {
  return (
    <header>
      <div class="brand">
        <Logo />
        Fons <span>Studio</span>
      </div>
      <button type="button" class="ghost" onClick={onShare}>
        <Icon name="link" />
        {isOnWeb() ? "Copy link" : "Copy code"}
      </button>
    </header>
  );
}

function Logo() {
  return (
    <svg
      width="37"
      height="37"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
    >
      {[-89, -67, -45, -23, -1].map((angle) => (
        <ellipse
          key={angle}
          cx="20"
          cy="20"
          rx="18"
          ry="7"
          transform={`rotate(${angle} 20 20)`}
        />
      ))}
    </svg>
  );
}

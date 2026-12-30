import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export function TruckArtEdge() {
  return <div className="truck-art-edge" aria-hidden="true" />;
}

export function PrimaryButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="btn btn--primary" />;
}

export function GhostButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="btn btn--ghost" />;
}

export function TextButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="btn btn--text" />;
}

export interface RoleCardProps {
  title: string;
  detail: string;
  selected?: boolean;
  takenBy?: string;
  onSelect?: () => void;
}

export function RoleCard({ title, detail, selected, takenBy, onSelect }: RoleCardProps) {
  const taken = Boolean(takenBy);
  return (
    <button
      type="button"
      className={`role-card${selected ? " role-card--selected" : ""}${taken ? " role-card--taken" : ""}`}
      aria-pressed={selected}
      disabled={taken}
      onClick={onSelect}
    >
      <span className="role-card__title">{title}</span>
      <span className="role-card__detail">{taken ? `Taken by ${takenBy} — locked` : detail}</span>
      {selected && <span className="role-card__badge">Your role</span>}
    </button>
  );
}

export interface TapPadProps {
  label: string;
  onTap: () => void;
}

/** Minimum 64px target. Pointer-down for low latency; Space/Enter for keyboard
 *  (native click would double-fire alongside pointer-down, so keydown is explicit). */
export function TapPad({ label, onTap }: TapPadProps) {
  return (
    <button
      type="button"
      className="tap-pad"
      onPointerDown={(e) => { e.preventDefault(); onTap(); }}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); onTap(); }
      }}
      aria-label={`Play ${label}`}
    >
      {label}
    </button>
  );
}

export type StateKind = "loading" | "empty" | "error" | "success";

export function StateBlock({
  kind,
  title,
  children,
  action,
}: {
  kind: StateKind;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={`state-block state-block--${kind}`} role={kind === "error" ? "alert" : "status"}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ShareLink({ url, onCopy, copied }: { url: string; onCopy: () => void; copied: boolean }) {
  return (
    <div className="share-link">
      <label htmlFor="share-url">Your mehfil link</label>
      <div className="share-link__row">
        <input id="share-url" readOnly value={url} onFocus={(e) => e.target.select()} />
        <PrimaryButton onClick={onCopy}>{copied ? "Copied" : "Copy link"}</PrimaryButton>
      </div>
      <p className="hint">
        {copied ? "Copied — send it to someone and they'll add the next layer." : "Unlisted link. Only people you send it to can open it."}
      </p>
    </div>
  );
}

/** Destructive action: first tap arms, second confirms. No accidental deletes. */
export function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <TextButton onClick={() => setArmed(true)}>Delete this mehfil</TextButton>;
  return (
    <span>
      <TextButton onClick={onDelete}>Yes, delete it for everyone</TextButton>
      <TextButton onClick={() => setArmed(false)}>Keep it</TextButton>
    </span>
  );
}

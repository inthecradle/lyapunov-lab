type Props = {
  className: string;
  groupLabel?: string;
  yaw: number;
  elevation: number;
  yawLabel: string;
  elevationLabel: string;
  onYawChange: (yaw: number) => void;
  onElevationChange: (elevation: number) => void;
};

/** Shared yaw/elevation range controls for collective 3D terrain views. */
export default function CollectiveCameraControls({
  className,
  groupLabel,
  yaw,
  elevation,
  yawLabel,
  elevationLabel,
  onYawChange,
  onElevationChange,
}: Props) {
  return (
    <div
      className={className}
      role={groupLabel ? "group" : undefined}
      aria-label={groupLabel}
    >
      <label>
        回転{" "}
        <input
          type="range"
          min="-80"
          max="80"
          step="1"
          value={yaw}
          aria-label={yawLabel}
          onChange={(event) => onYawChange(Number(event.target.value))}
        />
        <output>{yaw}°</output>
      </label>
      <label>
        仰角{" "}
        <input
          type="range"
          min="22"
          max="65"
          step="1"
          value={elevation}
          aria-label={elevationLabel}
          onChange={(event) => onElevationChange(Number(event.target.value))}
        />
        <output>{elevation}°</output>
      </label>
    </div>
  );
}

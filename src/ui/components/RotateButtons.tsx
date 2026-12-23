import { Icon } from "./Icon.tsx";

interface RotateButtonsProps {
  /** The current angle in degrees, clockwise. */
  rotation: number;
  onRotate: (rotation: number) => void;
}

/** Two buttons that turn the drawing by 90 degrees. */
export function RotateButtons({ rotation, onRotate }: RotateButtonsProps) {
  return (
    <>
      <button
        type="button"
        title="Rotate left 90°"
        onClick={() => onRotate(toSliderAngle(rotation - 90))}
      >
        <Icon name="rotateLeft" />
      </button>
      <button
        type="button"
        title="Rotate right 90°"
        onClick={() => onRotate(toSliderAngle(rotation + 90))}
      >
        <Icon name="rotateRight" />
      </button>
    </>
  );
}

/** Gives the same direction as an angle from -179 to 180. */
function toSliderAngle(angle: number) {
  if (angle > 180) return angle - 360;
  if (angle <= -180) return angle + 360;
  return angle;
}

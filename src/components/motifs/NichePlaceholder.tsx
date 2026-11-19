/**
 * Empty media slot: an unlit niche (devakoshta).
 *
 * Two pilasters on a moulded base carry a cusped arch with a kalasa at its
 * crown; inside, a bowl lamp stands on the sill with its wick unlit. Nothing
 * radiates from it: an earlier draft ringed the arch with flames and it read
 * as a rising sun. This one is architecture, waiting.
 *
 * Line work only, in `ornament`. <Media> draws it for every unfilled slot
 * together with the slot's subject, so a layout is complete, and plainly
 * unfinished, before any photograph is chosen. Do not use it as decoration.
 */
type Props = {
  /** Height in px, or a CSS length. The drawing is 200 x 176. */
  height?: number | string;
  className?: string;
};

export function Niche({ height = 132, className = '' }: Props) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 176"
      className={className}
      style={{ height, aspectRatio: '200 / 176' }}
    >
      <g fill="none" stroke="var(--color-ornament)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
        {/* moulded base: sill, plinth, ground */}
        <path d="M44 146h112M36 155h128M28 164h144" />
        <path d="M44 146l-8 9M156 146l8 9" />
        {/* pilasters with base blocks and bracket capitals */}
        <path d="M52 146v-7h14v7M55 139V86M63 139V86" />
        <path d="M134 146v-7h14v7M137 139V86M145 139V86" />
        <path d="M50 86h18l3-7H47ZM132 86h18l3-7h-24Z" />
        {/* cusped arch springing from the capitals */}
        <path d="M59 79C59 66 66 59 76 58C78 46 88 38 100 32C112 38 122 46 124 58C134 59 141 66 141 79" />
        {/* kalasa at the crown */}
        <path d="M100 32v-4M96 24.5C96 21 104 21 104 24.5C104 27 102 28 100 28C98 28 96 27 96 24.5ZM100 21v-6" />
        {/* the lamp on the sill, unlit: bowl, foot, bare wick */}
        <path d="M85 131h30C114 139 108 143 100 143C92 143 86 139 85 131Z" />
        <path d="M94 146h12M115 131l4.5-2M100 131v-5" />
      </g>
      <g fill="none" stroke="var(--color-ornament)" strokeWidth={1.1} strokeLinecap="round" opacity={0.75}>
        {/* inner line of the arch: the depth of the recess */}
        <path d="M67 139V84C67 73 72 67 81 65.5C84 55 91 48 100 43C109 48 116 55 119 65.5C128 67 133 73 133 84V139" />
      </g>
    </svg>
  );
}

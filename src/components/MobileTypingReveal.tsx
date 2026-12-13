import PencilWritingReveal, { type PencilWritingRevealProps } from "@/components/PencilWritingReveal";

type MobileTypingRevealProps = PencilWritingRevealProps;

/**
 * Drop-in pencil-writing reveal used across section headings, subtitles, and bios.
 * Coordinates short subtitle delays (~160-240ms) right beneath an h2 heading so the
 * pencil finishes writing the heading before dropping down to write the subtitle.
 */
const MobileTypingReveal = ({ startDelay = 0, ...rest }: MobileTypingRevealProps) => {
  const coordinatedDelay = startDelay > 0 && startDelay <= 260 ? 640 : startDelay;
  return <PencilWritingReveal startDelay={coordinatedDelay} {...rest} />;
};

export default MobileTypingReveal;

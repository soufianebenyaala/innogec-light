/** Outils de mouvement. Sans effet si le système demande moins d'animations. */
export const canMove = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

/** Fait défiler un nombre jusqu'à sa nouvelle valeur. Renvoie de quoi arrêter. */
export function countTo(from: number, to: number, duration: number, show: (value: number) => void): () => void {
  if (!canMove() || from === to) {
    show(to);
    return () => undefined;
  }
  let frame = 0;
  let start: number | null = null;
  const step = (time: number) => {
    start ??= time;
    const progress = Math.min((time - start) / duration, 1);
    show(Math.round(from + (to - from) * easeOut(progress)));
    if (progress < 1) frame = requestAnimationFrame(step);
  };
  show(from);
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

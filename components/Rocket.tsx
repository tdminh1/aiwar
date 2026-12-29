/** Drawn in a box of 20 by 44, nose up. The flame is under the box's 32nd line. */
export function Rocket({ color }: { color: string }) {
  return (
    <>
      <path className="rocket-flame" d="M6.5 32h7q-.6 7-3.5 11-2.9-4-3.5-11z" fill="#ffb03a" />
      <path d="M5 20 .8 28.5V33L6 30zM15 20l4.2 8.5V33L14 30z" fill={color} />
      <path d="M10 1c4 4.3 6 9.5 6 15.5 0 5.5-1 10.5-2.5 15h-7C5 27 4 22 4 16.5 4 10.5 6 5.3 10 1z" fill="#fbfaf6" />
      <path d="M10 1c2.5 2.7 4.2 5.7 5.2 9H4.8C5.8 6.7 7.5 3.7 10 1z" fill={color} />
      <circle cx="10" cy="16.5" r="2.6" fill="#23283a" />
    </>
  );
}

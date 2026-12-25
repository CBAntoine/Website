// The app icon with room around it: `room` is in the icon's own units, 64 across. Leave `paper` empty for a see-through one.
export const icon = (room, paper = '#ffcc1a') => {
  const ticks = [[8, 15], [16, 9], [24, 15], [32, 21], [40, 15], [48, 9], [56, 15]].map(([x, y]) => `M${x} ${-room}V${y}`).join('');
  const size = 64 + 2 * room;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-room} ${-room} ${size} ${size}">${paper && `<path fill="${paper}" d="M${-room} ${-room}h${size}v${size}H${-room}z"/>`}
<path stroke="#14212b" stroke-width="2.6" d="${ticks}"/><path fill="#1b4f9c" d="M8 56V46h12V36h12V26h12V16h16v14L30 56z"/></svg>`;
};

export function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function InitialsBubble({ name, className = "", style, title }) {
  return (
    <span title={title} style={style} className={`grid shrink-0 place-items-center rounded-full font-extrabold text-white ${className}`}>
      {getInitials(name)}
    </span>
  );
}

export default InitialsBubble;

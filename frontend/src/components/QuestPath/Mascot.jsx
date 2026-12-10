function Mascot({ image, top }) {
  return (
    <div
      aria-hidden="true"
      className="absolute left-[62%] hidden w-24 transition-[top] duration-700 ease-in-out sm:block"
      style={{ top }}
    >
      <img src={image} alt="" className="w-full" />
    </div>
  );
}

export default Mascot;

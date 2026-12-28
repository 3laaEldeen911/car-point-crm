// The decorative background shared by the two public screens: the hexagon
// texture, the glow and the diagonal streaks. It is pure CSS, no images.
export default function Backdrop() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-hex opacity-40" />
      <div className="decor-glow pointer-events-none absolute inset-0" />
      <div className="streak-soft start-1/2 top-0 h-64 w-[520px] -translate-x-1/2" />
      <div className="streak -start-10 top-16 w-52 rotate-[24deg]" />
      <div className="streak -end-10 top-28 w-44 -rotate-[24deg]" />
      <div className="streak bottom-24 -start-12 w-48 rotate-[18deg] opacity-60" />
      <div className="streak bottom-40 -end-12 w-40 -rotate-[18deg] opacity-60" />
    </>
  )
}

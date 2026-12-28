// The client's own logo, cropped from the design he sent. The artwork is
// white-and-glow on transparency, so on the light theme it sits on a dark
// plate (see .logo-plate in index.css) instead of disappearing.
export default function Logo({ className = '', alt = 'CAR POINT — Automotive Store' }) {
  // Served from the site root rather than the bundle: it is the first thing
  // painted, so it is preloaded in index.html and never waits on JavaScript.
  return (
    <span className="logo-plate">
      {/* Same artwork at the same size, in a smaller file: 21 kB instead of
          51 kB, which is the largest thing on the customer form. Browsers that
          cannot read AVIF fall back to the WebP. */}
      <picture className="block">
        <source srcSet={import.meta.env.BASE_URL + 'logo.avif'} type="image/avif" />
        <img
          src={import.meta.env.BASE_URL + 'logo.webp'}
          alt={alt}
          width="448"
          height="279"
          fetchpriority="high"
          decoding="async"
          className={className}
        />
      </picture>
    </span>
  )
}
